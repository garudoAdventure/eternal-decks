import { 
  SubscribeMessage,
  WebSocketGateway,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { RoomStatus } from '@shared/types';
import { RoomService } from './room.service';
import { GameManagerService } from '../game/game-manager.service';

const ROOM_CLEANUP_DELAY_MS = 30_000;

@WebSocketGateway({ cors: { origin: process.env.FRONTEND_URL ?? 'http://localhost:4200' } })
export class RoomGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private cleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private roomService: RoomService,
    private gameManager: GameManagerService,
    private jwtService: JwtService
  ) {}

  private broadcastRoomList() {
    this.server.emit('roomListUpdated', this.roomService.listRooms());
  }
  
  handleConnection(client: Socket) {
    const token = client.handshake.auth.token;
    try {
      const payload = this.jwtService.verify(token);
      client.data.playerId = payload.id;
      client.data.playerName = payload.name;
    } catch {
      client.emit('authError', 'token 驗證失敗');
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const playerId = client.data.playerId;
    const affectedRooms = this.roomService.handleDisconnect(playerId);
    affectedRooms.forEach((room) => this.server.to(room.id).emit('roomUpdated', room));

    this.roomService.listRooms()
      .filter((room) => room.status !== RoomStatus.WAITING && room.players.some((p) => p.playerId == playerId))
      .forEach((room) => this.scheduleRoomCleanup(room.id));

    this.broadcastRoomList();
  }

  // 開局後所有玩家都斷線超過一段時間，才刪除房間與遊戲，避免重新整理分頁就被清掉
  private scheduleRoomCleanup(roomId: string) {
    clearTimeout(this.cleanupTimers.get(roomId));
    this.cleanupTimers.set(roomId, setTimeout(() => {
      this.cleanupTimers.delete(roomId);
      const room = this.roomService.listRooms().find((r) => r.id == roomId);
      if (!room) { return; }

      const onlinePlayerIds = new Set(
        Array.from(this.server.sockets.sockets.values()).map((s) => s.data.playerId)
      );
      if (room.players.some((p) => onlinePlayerIds.has(p.playerId))) { return; }

      this.roomService.deleteRoom(roomId);
      this.gameManager.deleteGame(roomId);
      this.broadcastRoomList();
    }, ROOM_CLEANUP_DELAY_MS));
  }
  
  @SubscribeMessage('createRoom')
  createRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.joinRoom(data.roomId, client);
    client.join(data.roomId);
    this.server.to(room.id).emit('roomUpdated', room);
    this.broadcastRoomList();
  }

  @SubscribeMessage('joinRoom')
  joinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.joinRoom(data.roomId, client);
    client.join(room.id);
    this.server.to(room.id).emit('roomUpdated', room);
    this.broadcastRoomList();
  }

  // 已開局的房間只有原本的玩家能回到遊戲
  @SubscribeMessage('rejoinGame')
  rejoinGame(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.listRooms().find((r) => r.id == data.roomId);
    if (!room || room.status === RoomStatus.WAITING) { return; }
    if (!room.players.some((p) => p.playerId == client.data.playerId)) { return; }
    client.join(room.id);
    client.emit('rejoinGame', room.id);
  }

  @SubscribeMessage('leaveRoom')
  leaveRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.leaveRoom(data.roomId, client.data.playerId);
    client.leave(data.roomId);
    if (room) { this.server.to(room.id).emit('roomUpdated', room); }
    this.broadcastRoomList();
  }

  @SubscribeMessage('getRoomList')
  getRoomList(){
    this.broadcastRoomList();
  }

  @SubscribeMessage('getRoom')
  getRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.listRooms().find((r) => { return r.id == data.roomId; });
    if (room) {
      client.join(room.id);
      client.emit('roomUpdated', room);
    } else {
      client.emit('joinRoomError', '不存在');
    }
  }

  @SubscribeMessage('startGame')
  startGame(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = this.roomService.listRooms().find((r) => { return r.id == data.roomId; });
    room.status = RoomStatus.GAME_START;
    this.gameManager.createGame(data.roomId, room.players, this.server);
    this.server.to(data.roomId).emit('roomUpdated', room);
    this.broadcastRoomList();
  }
}
