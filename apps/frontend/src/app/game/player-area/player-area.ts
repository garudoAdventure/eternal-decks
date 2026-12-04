import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { CdkDrag, CdkDragEnd, CdkDragMove, CdkDragStart } from '@angular/cdk/drag-drop'
import { Color, GameEvent, CardSize, CardType } from '@shared/types';
import { Card } from '../Card/card';
import { SocketService } from '../../core/socket.service';
import { GameBoardStateService } from '../gameBoardState.service';
import { GameActionStateService } from '../gameActionState.service';
import { FieldDropZoneService } from '../field/field-drop-zone.service';
import { PlayerTokenService } from '../player-token-overlay/player-token.service';

@Component({
  selector: 'app-player-area',
  imports: [CommonModule, MatCardModule, MatIconModule, Card, CdkDrag],
  templateUrl: './player-area.html',
  styleUrl: './player-area.scss',
})
export class PlayerArea {
  get CardType() { return CardType; }
  get CardSize() { return CardSize; }

  private socketService = inject(SocketService);
  private gameBoardState = inject(GameBoardStateService);
  private gameActionState = inject(GameActionStateService);
  private dropZone = inject(FieldDropZoneService);
  private playerTokenService = inject(PlayerTokenService);

  players = this.gameBoardState.players;
  tokens = this.playerTokenService.tokens;
  selectedCard = this.gameActionState.selectedCard;
  validField = this.gameActionState.validField;
  validPlayer = this.gameActionState.validPlayer;
  validHandCard = this.gameActionState.validHandCard;

  cardDragDistance = 0;

  private draggingCardIdx: number | null = null;

  onSelectPlayer(id: string) {
    this.socketService.emit(GameEvent.SELECT_PLAYER, {
      roomId: sessionStorage.getItem('roomId'),
      playerId: id
    });
  }

  onSelectCard(idx: number) {
    if (this.cardDragDistance > 10) return;
    this.socketService.emit(GameEvent.SELECT_CARD, {
      roomId: sessionStorage.getItem('roomId'),
      cardIdx: idx
    });
  }

  useCard($event: MouseEvent, idx: number) {
    $event.stopPropagation();
    this.socketService.emit(GameEvent.USE_CARD, {
      roomId: sessionStorage.getItem('roomId'),
      cardIdx: idx
    });
  }

  rotateCard($event: MouseEvent, idx: number) {
    $event.stopPropagation();
    this.socketService.emit(GameEvent.ROTATE_CARD, {
      roomId: sessionStorage.getItem('roomId'),
      cardIdx: idx
    });
  }

  resetCardDragDistance() {
    this.cardDragDistance = 0;
  }

  onDragEndToken(event: CdkDragEnd, playerId: string, tokenIdx: number) {
    event.source.reset();
    if (!this.playerTokenService.isInGameBoardRect(event.dropPoint)) return;

    const pos = this.playerTokenService.screenToBoardPos(event.dropPoint);
    this.playerTokenService.placeToken(playerId, tokenIdx, pos);
  }

  onDragStarted(event: CdkDragStart, idx: number) {
    this.draggingCardIdx = idx;
    this.dropZone.startDrag();

    this.socketService.emit(GameEvent.DRAG_CARD, {
      roomId: sessionStorage.getItem('roomId'),
      cardIdx: idx
    });
  }

  onDragMoved(event: CdkDragMove) {
    this.dropZone.updateDragPos(event.pointerPosition);

    const x = event.distance.x;
    const y = event.distance.y;
    this.cardDragDistance = Math.sqrt(x * x + y * y);
  }

  onDragEnded(event: CdkDragEnd, cardId: string) {
    const cardIdx = this.draggingCardIdx;
    this.draggingCardIdx = null;

    const target = this.dropZone.endDrag();
    event.source.reset();

    if (target === null) return;

    if (target === 'river') {
      this.socketService.emit(GameEvent.PLAY_CARD_TO_RIVER, {
        roomId: sessionStorage.getItem('roomId'),
        cardIdx
      });
    } else {
      const fieldIdx = target;
      if (this.validField()[fieldIdx]) {
        this.socketService.emit(GameEvent.PLAY_CARD_TO_FIELD, {
          roomId: sessionStorage.getItem('roomId'),
          fieldIdx,
          cardIdx
        });
      }
    }
  }

  getColorStr(color: Color) {
    switch(color) {
      case Color.RED:
        return 'red';
      case Color.GREEN:
        return 'green';
      case Color.BLUE:
        return 'blue';
      case Color.YELLOW:
        return 'yellow';
      default:
        return '';
    }
  }
}
