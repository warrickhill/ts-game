import { expect, test } from "bun:test";
import { ChessGame } from "./chess.ts";

test("starts with a full board and moves a white pawn on click", () => {
    const chess = new ChessGame();

    expect(chess.board.flat().filter(Boolean)).toHaveLength(32);
    chess.clickSquare(4, 6);
    chess.clickSquare(4, 4);

    expect(chess.board[6][4]).toBeNull();
    expect(chess.board[4][4]).toEqual({ type: "pawn", color: "white", moved: true });
    expect(chess.turn).toBe("black");
});

test("rejects illegal moves and does not let a player move the opponent's pieces", () => {
    const chess = new ChessGame();

    chess.clickSquare(4, 6);
    chess.clickSquare(4, 3);
    expect(chess.board[6][4]).toEqual({ type: "pawn", color: "white", moved: false });

    chess.clickSquare(4, 1);
    chess.clickSquare(4, 3);
    expect(chess.board[1][4]).toEqual({ type: "pawn", color: "black", moved: false });
    expect(chess.turn).toBe("white");
});

test("a pawn can move two squares only from its starting rank", () => {
    const chess = new ChessGame();
    chess.board[6][4] = null;
    chess.board[4][4] = { type: "pawn", color: "white", moved: false };

    chess.clickSquare(4, 4);
    chess.clickSquare(4, 2);

    expect(chess.board[4][4]).toEqual({ type: "pawn", color: "white", moved: false });
    expect(chess.board[2][4]).toBeNull();
});

test("does not allow a move that leaves the king in check", () => {
    const chess = new ChessGame();
    chess.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    chess.board[7][4] = { type: "king", color: "white", moved: false };
    chess.board[0][0] = { type: "king", color: "black", moved: false };
    chess.board[0][4] = { type: "rook", color: "black", moved: false };
    chess.board[4][6] = { type: "bishop", color: "black", moved: false };

    chess.clickSquare(4, 7);
    chess.clickSquare(3, 7);

    expect(chess.board[7][4]).toEqual({ type: "king", color: "white", moved: false });
    expect(chess.board[7][3]).toBeNull();
});

test("castles only across empty, unattacked squares", () => {
    const chess = new ChessGame();
    chess.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    chess.board[7][4] = { type: "king", color: "white", moved: false };
    chess.board[7][7] = { type: "rook", color: "white", moved: false };
    chess.board[0][4] = { type: "king", color: "black", moved: false };

    chess.clickSquare(4, 7);
    chess.clickSquare(6, 7);

    expect(chess.board[7][6]).toEqual({ type: "king", color: "white", moved: true });
    expect(chess.board[7][5]).toEqual({ type: "rook", color: "white", moved: true });
});

test("cannot castle through a square attacked by an enemy rook", () => {
    const chess = new ChessGame();
    chess.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    chess.board[7][4] = { type: "king", color: "white", moved: false };
    chess.board[7][7] = { type: "rook", color: "white", moved: false };
    chess.board[0][0] = { type: "king", color: "black", moved: false };
    chess.board[0][5] = { type: "rook", color: "black", moved: false };

    chess.clickSquare(4, 7);
    chess.clickSquare(6, 7);

    expect(chess.board[7][4]).toEqual({ type: "king", color: "white", moved: false });
    expect(chess.board[7][7]).toEqual({ type: "rook", color: "white", moved: false });
});

test("captures a pawn en passant immediately after its two-square move", () => {
    const chess = new ChessGame();
    chess.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    chess.board[7][4] = { type: "king", color: "white", moved: false };
    chess.board[0][4] = { type: "king", color: "black", moved: false };
    chess.board[3][4] = { type: "pawn", color: "white", moved: true };
    chess.board[1][3] = { type: "pawn", color: "black", moved: false };
    chess.turn = "black";

    chess.clickSquare(3, 1);
    chess.clickSquare(3, 3);
    chess.clickSquare(4, 3);
    chess.clickSquare(3, 2);

    expect(chess.board[3][3]).toBeNull();
    expect(chess.board[2][3]).toEqual({ type: "pawn", color: "white", moved: true });
});

test("promotes a pawn to a queen on the last rank", () => {
    const chess = new ChessGame();
    chess.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    chess.board[7][4] = { type: "king", color: "white", moved: false };
    chess.board[0][4] = { type: "king", color: "black", moved: false };
    chess.board[1][0] = { type: "pawn", color: "white", moved: true };

    chess.clickSquare(0, 1);
    chess.clickSquare(0, 0);

    expect(chess.board[0][0]).toEqual({ type: "queen", color: "white", moved: true });
});

test("detects checkmate", () => {
    const chess = new ChessGame();

    chess.clickSquare(5, 6);
    chess.clickSquare(5, 5);
    chess.clickSquare(4, 1);
    chess.clickSquare(4, 3);
    chess.clickSquare(6, 6);
    chess.clickSquare(6, 4);
    chess.clickSquare(3, 0);
    chess.clickSquare(7, 4);

    expect(chess.status).toBe("checkmate");
});
