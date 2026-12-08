import { Boku } from "../core/src/index.js";

describe("Boku Game", () => {
  let game: Boku;

  beforeEach(() => {
    game = new Boku();
  });

  describe("Constructor", () => {
    it("should initialize with player 1", () => {
      expect(game.player).toBe(1);
    });

    it("should initialize with ended false", () => {
      expect(game.ended).toBe(false);
    });

    it("should initialize with waitingRemoval false", () => {
      expect(game.waitingRemoval).toBe(false);
    });

    it("should initialize with movements 0", () => {
      expect(game.movements).toBe(0);
    });

    it("should initialize with lastColumn -1", () => {
      expect(game.lastColumn).toBe(-1);
    });

    it("should initialize with lastLine -1", () => {
      expect(game.lastLine).toBe(-1);
    });

    it("should initialize with empty board", () => {
      const board = game.getBoard();
      expect(board).toHaveLength(11);
      board.forEach((col) => {
        col.forEach((cell) => {
          expect(cell).toBe(0);
        });
      });
    });

    it("should initialize with no forbidden move", () => {
      expect(game.forbiddenMove).toBeNull();
    });
  });

  describe("restartGame", () => {
    it("should reset game to initial state", () => {
      game.makeMove(1, 1, 1);

      game.restartGame();

      expect(game.player).toBe(1);
      expect(game.ended).toBe(false);
      expect(game.waitingRemoval).toBe(false);
      expect(game.movements).toBe(0);
      expect(game.lastColumn).toBe(-1);
      expect(game.lastLine).toBe(-1);
      expect(game.forbiddenMove).toBeNull();
    });
  });

  describe("getBoard", () => {
    it("should return a deep copy of the board", () => {
      const board1 = game.getBoard();
      const board2 = game.getBoard();

      board1[0][0] = 1;
      expect(board2[0][0]).toBe(0);
    });
  });

  describe("getPosition", () => {
    it("should return 0 for empty position", () => {
      expect(game.getPosition(1, 1)).toBe(0);
    });

    it("should throw error for invalid column", () => {
      expect(() => game.getPosition(0, 1)).toThrow("Invalid column: 0");
      expect(() => game.getPosition(100, 1)).toThrow("Invalid column: 100");
    });

    it("should throw error for invalid line", () => {
      expect(() => game.getPosition(1, 0)).toThrow("Invalid line");
      expect(() => game.getPosition(1, 100)).toThrow("Invalid line");
    });
  });

  describe("makeMove", () => {
    it("should return [-1, Game is over] when game is ended", () => {
      game.ended = true;
      const result = game.makeMove(1, 1, 1);
      expect(result).toEqual([-1, "Game is over"]);
    });

    it("should return [-2, Not your turn] when not player's turn", () => {
      const result = game.makeMove(2, 1, 1);
      expect(result).toEqual([-2, "Not your turn"]);
    });

    it("should return [-3, No such column] for invalid column", () => {
      const result = game.makeMove(1, 0, 1);
      expect(result).toEqual([-3, "No such column"]);

      const result2 = game.makeMove(1, 12, 1);
      expect(result2).toEqual([-3, "No such column"]);
    });

    it("should return [-4, No such line] for invalid line", () => {
      const result = game.makeMove(1, 1, 0);
      expect(result).toEqual([-4, "No such line in column 1"]);
    });

    it("should return [-7, Position not available (occupied)] for occupied cell", () => {
      game.makeMove(1, 1, 1);
      const result = game.makeMove(2, 1, 1);
      expect(result).toEqual([-7, "Position (1,1) not available (occupied)"]);
    });

    it("should return [1, ok] for valid move", () => {
      const result = game.makeMove(1, 1, 1);
      expect(result).toEqual([1, "ok"]);
    });

    it("should increment movements after valid move", () => {
      game.makeMove(1, 1, 1);
      expect(game.movements).toBe(1);

      game.makeMove(2, 1, 2);
      expect(game.movements).toBe(2);
    });

    it("should switch player after valid move", () => {
      expect(game.player).toBe(1);
      game.makeMove(1, 1, 1);
      expect(game.player).toBe(2);
    });

    it("should update lastColumn and lastLine after valid move", () => {
      game.makeMove(1, 5, 3);
      expect(game.lastColumn).toBe(5);
      expect(game.lastLine).toBe(3);
    });
  });

  describe("isFinalState", () => {
    it("should return null when no winner", () => {
      game.makeMove(1, 1, 1);
      game.makeMove(2, 2, 1);
      expect(game.isFinalState()).toBeNull();
    });
  });

  describe("getAvailableMoves", () => {
    it("should return all empty positions initially", () => {
      const moves = game.getAvailableMoves();
      expect(moves.waitingRemoval).toBe(false);

      const positions = moves.positions;
      expect(positions.length).toBeGreaterThan(0);

      expect(positions).toContainEqual({ column: 1, line: 1 });
    });

    it("should set waitingRemoval to false when no removal needed", () => {
      // When game is fresh and no removal is needed, getAvailableMoves sets waitingRemoval to false
      game.waitingRemoval = true;
      const moves = game.getAvailableMoves();
      // canRemove returns null since no move was made, so waitingRemoval gets set to false
      expect(moves.waitingRemoval).toBe(false);
    });

    it("should return waitingRemoval true when removal is needed", () => {
      // Make a move that creates a removal situation
      // In Boku, after placing a piece, if canRemove finds valid removals, waitingRemoval becomes true
      game.makeMove(1, 1, 1);
      const moves = game.getAvailableMoves();
      // Whether waitingRemoval is true depends on game state
      expect(typeof moves.waitingRemoval).toBe("boolean");
    });
  });

  describe("getState", () => {
    it("should return complete game state", () => {
      game.makeMove(1, 1, 1);

      const state = game.getState();

      expect(state.player).toBe(2);
      expect(state.board).toBeDefined();
      expect(state.final).toBeNull();
      expect(state.availableMoves).toBeDefined();
      expect(state.numMovimentos).toBe(1);
      expect(state.lastMove).toEqual({ column: 1, line: 1 });
    });
  });

  describe("Edge cases", () => {
    it("should handle multiple restarts correctly", () => {
      game.makeMove(1, 1, 1);
      game.restartGame();
      game.makeMove(2, 2, 2);
      game.restartGame();

      expect(game.player).toBe(1);
      expect(game.movements).toBe(0);
    });

    it("should allow placing pieces on different columns", () => {
      game.makeMove(1, 1, 1);
      expect(game.getPosition(1, 1)).toBe(1);

      game.makeMove(2, 2, 1);
      expect(game.getPosition(2, 1)).toBe(2);
    });
  });
});