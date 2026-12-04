import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CdkDrag, CdkDragEnd, CdkDragMove } from '@angular/cdk/drag-drop'
import { Color, Position } from '@shared/types';
import { GameBoardStateService } from '../gameBoardState.service';
import { PlayerTokenService } from './player-token.service';

@Component({
  selector: 'app-player-token-overlay',
  imports: [CommonModule, CdkDrag],
  templateUrl: './player-token-overlay.html',
  styleUrl: './player-token-overlay.scss',
})
export class PlayerTokenOverlay {
  private gameBoardState = inject(GameBoardStateService);
  private playerTokenService = inject(PlayerTokenService);

  players = this.gameBoardState.players;
  tokens = this.playerTokenService.tokens;

  onDragMoved(event: CdkDragMove, tokenIdx: number) {
    this.playerTokenService.sendDragPos(tokenIdx, this.getDraggedPos(event));
  }

  onDragEnded(event: CdkDragEnd, playerId: string, tokenIdx: number) {
    // 放開時游標在版圖外，token 回到玩家區
    const pos = this.playerTokenService.isInGameBoardRect(event.dropPoint)
      ? this.getDraggedPos(event)
      : null;
    event.source.reset();
    this.playerTokenService.placeToken(playerId, tokenIdx, pos);
  }

  private getDraggedPos(event: CdkDragMove | CdkDragEnd): Position {
    const token = event.source.element.nativeElement;
    return this.playerTokenService.clampToBoard({
      x: token.offsetLeft + event.distance.x,
      y: token.offsetTop + event.distance.y
    });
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
