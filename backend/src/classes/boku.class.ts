export type Player = 1 | 2;
export type CellState = 0 | 1 | 2;
export type GameResult = Player | null;

export interface Position {
  column: number;
  line: number;
}

export interface MoveResult {
  code: number;
  message: string;
}

export type MoveResultTuple = [number, string];

export interface AvailableMoves {
  waitingRemoval: boolean;
  positions: Position[];
}

export interface GameState {
  player: Player;
  board: CellState[][];
  final: GameResult;
  availableMoves: AvailableMoves;
  numMovimentos: number;
  lastMove: Position;
}

const BOARD_COLUMNS = 11;
const MIN_COLUMN_HEIGHT = 5;
const MAX_COLUMN_HEIGHT = 10;
const WIN_LENGTH = 5;

const DIAGS_1: Position[] = [
  { column: 1, line: 1 },
  { column: 1, line: 2 },
  { column: 1, line: 3 },
  { column: 1, line: 4 },
  { column: 1, line: 5 },
  { column: 2, line: 6 },
  { column: 3, line: 7 },
  { column: 4, line: 8 },
  { column: 5, line: 9 },
  { column: 6, line: 10 },
];

const DIAGS_2: Position[] = [
  { column: 6, line: 1 },
  { column: 5, line: 1 },
  { column: 4, line: 1 },
  { column: 3, line: 1 },
  { column: 2, line: 1 },
  { column: 1, line: 1 },
  { column: 1, line: 2 },
  { column: 1, line: 3 },
  { column: 1, line: 4 },
  { column: 1, line: 5 },
];

function createEmptyBoard(): CellState[][] {
  const board: CellState[][] = [];
  for (let column = 0; column < BOARD_COLUMNS; column++) {
    let height: number;
    if (column <= 5) {
      height = MIN_COLUMN_HEIGHT + column;
    } else {
      height = MAX_COLUMN_HEIGHT + 5 - column;
    }
    board.push(new Array(height).fill(0));
  }
  return board;
}

function deepCloneBoard(board: CellState[][]): CellState[][] {
  return board.map((col) => [...col]);
}

function arraysEqual(a: Position, b: Position): boolean {
  return a.column === b.column && a.line === b.line;
}

function positionToKey(pos: Position): string {
  return `${pos.column},${pos.line}`;
}

export class Boku {
  private board: CellState[][];
  public player: Player;
  public ended: boolean;
  public waitingRemoval: boolean;
  public forbiddenMove: Position | null;
  public movements: number;
  public lastColumn: number;
  public lastLine: number;

  constructor() {
    this.board = createEmptyBoard();
    this.player = 1;
    this.ended = false;
    this.waitingRemoval = false;
    this.forbiddenMove = null;
    this.movements = 0;
    this.lastColumn = -1;
    this.lastLine = -1;
  }

  public restartGame(): void {
    this.board = createEmptyBoard();
    this.player = 1;
    this.ended = false;
    this.waitingRemoval = false;
    this.forbiddenMove = null;
    this.movements = 0;
    this.lastColumn = -1;
    this.lastLine = -1;
  }

  public getPosition(column: number, line: number): CellState {
    const col = this.board[column - 1];
    if (!col) throw new Error(`Invalid column: ${column}`);
    const cell = col[line - 1];
    if (cell === undefined) throw new Error(`Invalid line: ${line} for column ${column}`);
    return cell;
  }

  public setPosition(column: number, line: number, state: CellState): CellState[][] {
    const newBoard = deepCloneBoard(this.board);
    const col = newBoard[column - 1];
    if (!col) throw new Error(`Invalid column: ${column}`);
    col[line - 1] = state;
    return newBoard;
  }

  public placePiece(column: number, line: number, state: CellState): void {
    this.board = this.setPosition(column, line, state);
  }

  public getNeighbors(column: number, line: number): (Position | null)[] {
    const neighbors: (Position | null)[] = [];

    if (line > 1) {
      neighbors.push({ column, line: line - 1 });
    } else {
      neighbors.push(null);
    }

    if ((column < 6 || line > 1) && column < this.board.length) {
      if (column >= 6) {
        neighbors.push({ column: column + 1, line: line - 1 });
      } else {
        neighbors.push({ column: column + 1, line });
      }
    } else {
      neighbors.push(null);
    }

    if ((column > 6 || line > 1) && column > 1) {
      if (column > 6) {
        neighbors.push({ column: column - 1, line });
      } else {
        neighbors.push({ column: column - 1, line: line - 1 });
      }
    } else {
      neighbors.push(null);
    }

    if (line < (this.board[column - 1]?.length ?? 0)) {
      neighbors.push({ column, line: line + 1 });
    } else {
      neighbors.push(null);
    }

    if (
      (column < 6 || line < (this.board[column - 1]?.length ?? 0)) &&
      column < this.board.length
    ) {
      if (column < 6) {
        neighbors.push({ column: column + 1, line: line + 1 });
      } else {
        neighbors.push({ column: column + 1, line });
      }
    } else {
      neighbors.push(null);
    }

    if ((column > 6 || line < (this.board[column - 1]?.length ?? 0)) && column > 1) {
      if (column > 6) {
        neighbors.push({ column: column - 1, line: line + 1 });
      } else {
        neighbors.push({ column: column - 1, line });
      }
    } else {
      neighbors.push(null);
    }

    return neighbors;
  }

  public canRemove(player: Player): Position[] | null {
    if (this.lastColumn < 0 || this.lastLine < 0) return null;

    const removals: Position[] = [];
    const opponent: Player = player === 1 ? 2 : 1;
    const pattern1 = player === 1 ? "1221" : "2112";
    const pattern2 = player === 1 ? "2112" : "1221";

    const checkVertical = (startLine: number, endLine: number): void => {
      let s = "";
      const col = this.board[this.lastColumn - 1];
      if (!col) return;
      for (let line = startLine; line <= endLine; line++) {
        const cell = col[line - 1];
        if (cell === undefined) continue;
        s += cell;
      }
      if (s.includes(pattern1)) {
        removals.push(
          { column: this.lastColumn, line: this.lastLine - 1 },
          { column: this.lastColumn, line: this.lastLine - 2 }
        );
      }
      if (s.includes(pattern2)) {
        removals.push(
          { column: this.lastColumn, line: this.lastLine + 1 },
          { column: this.lastColumn, line: this.lastLine + 2 }
        );
      }
    };

    checkVertical(
      Math.max(this.lastLine - 3, 1),
      this.lastLine
    );

    checkVertical(
      this.lastLine,
      Math.min(this.lastLine + 3, this.board[this.lastColumn - 1]?.length ?? 0)
    );

    const checkDiagonal = (neighborIndex: number): void => {
      let coords: Position | null = { column: this.lastColumn, line: this.lastLine };
      const path: Position[] = [];
      let s = "";

      for (let i = 0; i < 4; i++) {
        if (!coords) break;
        const col = this.board[coords.column - 1];
        if (!col) break;
        const cell = col[coords.line - 1];
        if (cell === undefined) break;
        
        path.push(coords);
        s += cell;

        if (s.includes(pattern1) || s.includes(pattern2)) {
          const sub = path.slice(-2);
          removals.push(...sub);
        }

        const neighbors = this.getNeighbors(coords.column, coords.line);
        coords = neighbors[neighborIndex] || null;
      }
    };

    checkDiagonal(1);
    checkDiagonal(5);
    checkDiagonal(2);
    checkDiagonal(4);

    return removals.length > 0 ? removals : null;
  }

  public isFinalState(): GameResult {
    for (let column = 0; column < this.board.length; column++) {
      let s = "";
      const col = this.board[column];
      if (!col) continue;
      for (let line = 0; line < col.length; line++) {
        const cell = col[line];
        if (cell === undefined) continue;
        s += cell;
        if (s.includes("11111")) return 1;
        if (s.includes("22222")) return 2;
      }
    }

    for (const diag of DIAGS_1) {
      let s = "";
      let coords: Position | null = { ...diag };
      while (coords) {
        const col = this.board[coords.column - 1];
        if (!col) break;
        const cell = col[coords.line - 1];
        if (cell === undefined) break;
        s += cell;
        if (s.includes("11111")) return 1;
        if (s.includes("22222")) return 2;
        const neighbors = this.getNeighbors(coords.column, coords.line);
        coords = neighbors[1] || null;
      }
    }

    for (const diag of DIAGS_2) {
      let s = "";
      let coords: Position | null = { ...diag };
      while (coords) {
        const col = this.board[coords.column - 1];
        if (!col) break;
        const cell = col[coords.line - 1];
        if (cell === undefined) break;
        s += cell;
        if (s.includes("11111")) return 1;
        if (s.includes("22222")) return 2;
        const neighbors = this.getNeighbors(coords.column, coords.line);
        coords = neighbors[4] || null;
      }
    }

    return null;
  }

  public getAvailableMoves(): AvailableMoves {
    const removalOptions = this.canRemove(this.player);

    if (removalOptions) {
      this.waitingRemoval = true;
      return { waitingRemoval: true, positions: removalOptions };
    }

    this.waitingRemoval = false;
    const moves: Position[] = [];

    for (let column = 0; column < this.board.length; column++) {
      const col = this.board[column];
      if (!col) continue;
      for (let line = 0; line < col.length; line++) {
        const cell = col[line];
        if (cell === undefined) continue;
        if (cell === 0) {
          const pos = { column: column + 1, line: line + 1 };
          if (!this.forbiddenMove || !arraysEqual(pos, this.forbiddenMove)) {
            moves.push(pos);
          }
        }
      }
    }

    return { waitingRemoval: false, positions: moves };
  }

  public getAvailableBoards(): { player: Player; boards: CellState[][][] } {
    const { positions } = this.getAvailableMoves();
    const boards = positions.map((pos) =>
      this.setPosition(pos.column, pos.line, this.player)
    );
    return { player: this.player, boards };
  }

  private takeTurn(): Player {
    this.player = this.player === 1 ? 2 : 1;
    return this.player;
  }

  public makeMove(player: Player, column: number, line: number): MoveResultTuple {
    if (this.ended) return [-1, "Game is over"];
    if (player !== this.player) return [-2, "Not your turn"];
    if (column - 1 >= this.board.length || column < 1)
      return [-3, "No such column"];
    const targetCol = this.board[column - 1];
    if (!targetCol || line < 1 || line > targetCol.length)
      return [-4, `No such line in column ${column}`];

    const pos = { column, line };
    if (this.forbiddenMove && arraysEqual(pos, this.forbiddenMove)) {
      return [
        -5,
        `Position (${column},${line}) not available (forbidden)`,
      ];
    }

    const currentState = this.getPosition(column, line);
    let newState: CellState;
    let forbiddenJustSet = false;

    if (this.waitingRemoval) {
      const validRemovals = this.canRemove(this.player) || [];
      const isValidRemoval = validRemovals.some((r) => arraysEqual(r, pos));
      if (!isValidRemoval) {
        return [-6, "Invalid removal"];
      }
      newState = 0;
      this.waitingRemoval = false;
      this.forbiddenMove = { column, line };
      forbiddenJustSet = true;
    } else {
      if (currentState !== 0) {
        return [
          -7,
          `Position (${column},${line}) not available (occupied)`,
        ];
      }
      newState = player;
    }

    this.board = this.setPosition(column, line, newState);

    if (!forbiddenJustSet) {
      this.forbiddenMove = null;
    }

    const winner = this.isFinalState();
    if (winner !== null) {
      this.ended = true;
      return [0, `${winner} wins`];
    }

    this.lastLine = line;
    this.lastColumn = column;

    const removalOptions = this.canRemove(this.player);
    if (removalOptions) {
      this.waitingRemoval = true;
      return [2, "must remove"];
    }

    this.takeTurn();
    this.movements += 1;

    return [1, "ok"];
  }

  public getBoard(): CellState[][] {
    return deepCloneBoard(this.board);
  }

  public getState(): GameState {
    return {
      player: this.player,
      board: this.getBoard(),
      final: this.isFinalState(),
      availableMoves: this.getAvailableMoves(),
      numMovimentos: this.movements,
      lastMove: { column: this.lastColumn, line: this.lastLine },
    };
  }
}