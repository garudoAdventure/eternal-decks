import { Color } from "./Color.enum"
import { CardData } from "./CardData.interface";

export interface Position {
  x: number;
  y: number;
}

// key 為玩家 ID；位置為 null 代表 token 還在玩家區，尚未放上版圖
export type PlayerTokens = Record<string, (Position | null)[]>;

export interface PlayerData {
  id: string;
  name: string;
  color: Color;
  hand: CardData[];
  deckNum: number;
}