import { AfterViewInit, Component, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { GameEvent } from '@shared/types';
import { SocketService } from '../core/socket.service';
import { Field } from './field/field';
import { River } from './river/river';
import { Discard } from './discard/discard';
import { PlayerArea } from './player-area/player-area';
import { ReviveArea } from './revive-area/revive-area';
import { JewelArea } from './jewel-area/jewel-area';
import { StageArea } from './stage-area/stage-area';
import { HeartArea } from './heart-area/heart-area';
import { PlayerTokenOverlay } from './player-token-overlay/player-token-overlay';
import { GameBoardStateService } from './gameBoardState.service';
import { GameActionStateService } from './gameActionState.service';
import { GameOverOverlay } from './gameover-overlay/gameover-overlay';
import { StageClearOverlay } from './stage-clear-overlay.ts/stage-clear-overlay';
import { CardPreviewOverlay } from './card-preview-overlay/card-preview-overlay';
import { PlayerTokenService } from './player-token-overlay/player-token.service';

@Component({
  selector: 'app-game',
  imports: [
    CommonModule, MatButtonModule,
    ReviveArea, Field, River, Discard, PlayerArea, JewelArea, StageArea, HeartArea,
    PlayerTokenOverlay, CardPreviewOverlay, GameOverOverlay, StageClearOverlay,
  ],
  templateUrl: './game.html',
  styleUrl: './game.scss',
})
export class Game implements OnInit, AfterViewInit {
  @ViewChild('gameBoard') gameBoardEl!: ElementRef;

  private socketService = inject(SocketService);
  private gameBoardState = inject(GameBoardStateService);
  private gameActionState = inject(GameActionStateService);
  private playerTokenService = inject(PlayerTokenService);

  stars = this.gameBoardState.stars;
  message = this.gameActionState.message;
  button = this.gameActionState.button;

  ngOnInit() {
    this.socketService.emit('loadGame', { roomId: sessionStorage.getItem('roomId') });
  }

  ngAfterViewInit(): void {
    this.playerTokenService.setGameBoardEl(this.gameBoardEl.nativeElement);
  }

  onClickConfirmButton() {
    this.socketService.emit(GameEvent.CONFIRM_ACTION, {
      roomId: sessionStorage.getItem('roomId'),
    });
  }
}