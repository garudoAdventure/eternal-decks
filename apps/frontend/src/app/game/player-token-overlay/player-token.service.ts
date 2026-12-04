import { inject, Injectable, signal } from "@angular/core";
import { GameEvent, PlayerTokens, Position } from "@shared/types";
import { SocketService } from "../../core/socket.service";

const TOKEN_SIZE = 40;
const SEND_INTERVAL_MS = 100;

@Injectable({ providedIn: 'root' })
export class PlayerTokenService {
  private socket = inject(SocketService);

  private gameBoardEl: HTMLElement | null = null;
  private lastSend = 0;

  readonly tokens = signal<PlayerTokens>({});

  constructor() {
    this.socket.on<PlayerTokens>('getPlayerTokenMove').subscribe((data) => {
      this.tokens.update((current) => ({ ...current, ...data }));
    });
  }

  setGameBoardEl(el: HTMLElement) {
    this.gameBoardEl = el;
  }

  isInGameBoardRect(pos: Position): boolean {
    if (!this.gameBoardEl) return false;
    const rect = this.gameBoardEl.getBoundingClientRect();
    return pos.x <= rect.right &&
      pos.x >= rect.left &&
      pos.y >= rect.top &&
      pos.y <= rect.bottom;
  }

  // 螢幕座標轉換成 token 置中於該點時，在版圖內的位置
  screenToBoardPos(screenPos: Position): Position {
    const rect = this.gameBoardEl!.getBoundingClientRect();
    return this.clampToBoard({
      x: screenPos.x - rect.left - TOKEN_SIZE / 2,
      y: screenPos.y - rect.top - TOKEN_SIZE / 2
    });
  }

  clampToBoard(pos: Position): Position {
    const maxX = this.gameBoardEl!.offsetWidth - TOKEN_SIZE;
    const maxY = this.gameBoardEl!.offsetHeight - TOKEN_SIZE;
    return {
      x: Math.min(Math.max(pos.x, 0), maxX),
      y: Math.min(Math.max(pos.y, 0), maxY)
    };
  }

  // 拖曳中只通知其他玩家，自己的位置在放下時才更新
  sendDragPos(tokenIdx: number, pos: Position) {
    const now = performance.now();
    if (now - this.lastSend < SEND_INTERVAL_MS) return;

    this.lastSend = now;
    this.emitMove(tokenIdx, pos);
  }

  placeToken(playerId: string, tokenIdx: number, pos: Position | null) {
    this.tokens.update((current) => {
      const playerTokens = [...(current[playerId] ?? [null, null])];
      playerTokens[tokenIdx] = pos;
      return { ...current, [playerId]: playerTokens };
    });
    this.emitMove(tokenIdx, pos);
  }

  private emitMove(tokenIdx: number, pos: Position | null) {
    this.socket.emit(GameEvent.MOVE_TOKEN, {
      roomId: sessionStorage.getItem('roomId'),
      tokenIdx,
      pos
    });
  }
}
