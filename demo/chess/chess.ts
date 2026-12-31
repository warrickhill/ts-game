export type PieceColor = "white" | "black";
export type PieceType = "pawn" | "knight" | "bishop" | "rook" | "queen" | "king";
export type Square = { column: number; row: number };
export type ChessPiece = { type: PieceType; color: PieceColor; moved: boolean };

const opposite = (color: PieceColor): PieceColor => (color === "white" ? "black" : "white");
const inside = ({ column, row }: Square) => column >= 0 && column < 8 && row >= 0 && row < 8;
const sameSquare = (a: Square, b: Square) => a.column === b.column && a.row === b.row;

const startingBoard = (): (ChessPiece | null)[][] => {
    const board = Array.from({ length: 8 }, () => Array<ChessPiece | null>(8).fill(null));
    const backRank: PieceType[] = [
        "rook",
        "knight",
        "bishop",
        "queen",
        "king",
        "bishop",
        "knight",
        "rook",
    ];
    for (let column = 0; column < 8; column++) {
        board[0][column] = { type: backRank[column], color: "black", moved: false };
        board[1][column] = { type: "pawn", color: "black", moved: false };
        board[6][column] = { type: "pawn", color: "white", moved: false };
        board[7][column] = { type: backRank[column], color: "white", moved: false };
    }
    return board;
};

export class ChessGame {
    board = startingBoard();
    turn: PieceColor = "white";
    selected: Square | null = null;
    private enPassant: Square | null = null;

    get status(): "playing" | "check" | "checkmate" | "stalemate" {
        const inCheck = this.isInCheck(this.turn);
        const hasMoves = this.hasLegalMoves(this.turn);
        if (!hasMoves) return inCheck ? "checkmate" : "stalemate";
        return inCheck ? "check" : "playing";
    }

    clickSquare(column: number, row: number): void {
        const square = { column, row };
        if (!inside(square)) return;

        const piece = this.board[row][column];
        if (this.selected) {
            if (sameSquare(this.selected, square)) {
                this.selected = null;
                return;
            }
            if (this.legalMoves(this.selected).some((move) => sameSquare(move, square))) {
                this.move(this.selected, square);
                this.selected = null;
                this.turn = opposite(this.turn);
                return;
            }
            if (piece?.color === this.turn) this.selected = square;
            return;
        }
        if (piece?.color === this.turn) this.selected = square;
    }

    legalMoves(square: Square, color: PieceColor = this.turn): Square[] {
        const piece = this.board[square.row]?.[square.column];
        if (!piece || piece.color !== color) return [];
        return this.pseudoMoves(square, piece).filter((move) => {
            const board = this.board.map((rank) => rank.map((cell) => (cell ? { ...cell } : null)));
            this.applyMove(board, square, move, this.enPassant);
            return !this.isInCheck(piece.color, board);
        });
    }

    private hasLegalMoves(color: PieceColor): boolean {
        return this.board.some((rank, row) =>
            rank.some(
                (piece, column) =>
                    piece?.color === color && this.legalMoves({ column, row }, color).length > 0,
            ),
        );
    }

    private pseudoMoves(from: Square, piece: ChessPiece): Square[] {
        const moves: Square[] = [];
        const add = (column: number, row: number) => {
            const to = { column, row };
            if (!inside(to)) return false;
            const target = this.board[row][column];
            if (target?.color === piece.color || target?.type === "king") return false;
            moves.push(to);
            return !target;
        };
        const ray = (directions: Square[]) => {
            for (const { column: dx, row: dy } of directions) {
                for (let step = 1; step < 8; step++) {
                    if (!add(from.column + dx * step, from.row + dy * step)) break;
                }
            }
        };

        switch (piece.type) {
            case "pawn": {
                const direction = piece.color === "white" ? -1 : 1;
                const nextRow = from.row + direction;
                if (
                    inside({ column: from.column, row: nextRow }) &&
                    !this.board[nextRow][from.column]
                ) {
                    moves.push({ column: from.column, row: nextRow });
                    const startRow = piece.color === "white" ? 6 : 1;
                    const doubleRow = from.row + direction * 2;
                    if (
                        from.row === startRow &&
                        !piece.moved &&
                        !this.board[doubleRow][from.column]
                    )
                        moves.push({ column: from.column, row: doubleRow });
                }
                for (const dx of [-1, 1]) {
                    const to = { column: from.column + dx, row: nextRow };
                    if (!inside(to)) continue;
                    const target = this.board[to.row][to.column];
                    if (
                        (target && target.color !== piece.color && target.type !== "king") ||
                        (this.enPassant && sameSquare(this.enPassant, to))
                    )
                        moves.push(to);
                }
                break;
            }
            case "knight":
                for (const [dx, dy] of [
                    [1, 2],
                    [2, 1],
                    [2, -1],
                    [1, -2],
                    [-1, -2],
                    [-2, -1],
                    [-2, 1],
                    [-1, 2],
                ])
                    add(from.column + dx, from.row + dy);
                break;
            case "bishop":
                ray([
                    { column: 1, row: 1 },
                    { column: 1, row: -1 },
                    { column: -1, row: 1 },
                    { column: -1, row: -1 },
                ]);
                break;
            case "rook":
                ray([
                    { column: 1, row: 0 },
                    { column: -1, row: 0 },
                    { column: 0, row: 1 },
                    { column: 0, row: -1 },
                ]);
                break;
            case "queen":
                ray([
                    { column: 1, row: 1 },
                    { column: 1, row: -1 },
                    { column: -1, row: 1 },
                    { column: -1, row: -1 },
                    { column: 1, row: 0 },
                    { column: -1, row: 0 },
                    { column: 0, row: 1 },
                    { column: 0, row: -1 },
                ]);
                break;
            case "king":
                for (let dx = -1; dx <= 1; dx++)
                    for (let dy = -1; dy <= 1; dy++)
                        if (dx || dy) add(from.column + dx, from.row + dy);
                if (!piece.moved && !this.isInCheck(piece.color)) {
                    for (const [rookColumn, kingColumn, emptyColumns, transitColumn] of [
                        [0, 2, [1, 2, 3], 3],
                        [7, 6, [5, 6], 5],
                    ] as const) {
                        const rook = this.board[from.row][rookColumn];
                        if (
                            from.column === 4 &&
                            from.row === (piece.color === "white" ? 7 : 0) &&
                            rook?.type === "rook" &&
                            rook.color === piece.color &&
                            !rook.moved &&
                            emptyColumns.every((column) => !this.board[from.row][column]) &&
                            !this.isSquareAttacked(
                                { column: transitColumn, row: from.row },
                                opposite(piece.color),
                            ) &&
                            !this.isSquareAttacked(
                                { column: kingColumn, row: from.row },
                                opposite(piece.color),
                            )
                        )
                            moves.push({ column: kingColumn, row: from.row });
                    }
                }
                break;
        }
        return moves;
    }

    private move(from: Square, to: Square): void {
        this.applyMove(this.board, from, to, this.enPassant);
        const piece = this.board[to.row][to.column];
        this.enPassant =
            piece?.type === "pawn" && Math.abs(to.row - from.row) === 2
                ? { column: from.column, row: (from.row + to.row) / 2 }
                : null;
    }

    private applyMove(
        board: (ChessPiece | null)[][],
        from: Square,
        to: Square,
        enPassant: Square | null,
    ): void {
        const piece = board[from.row][from.column];
        if (!piece) return;
        if (
            piece.type === "pawn" &&
            enPassant &&
            sameSquare(enPassant, to) &&
            from.column !== to.column
        )
            board[from.row][to.column] = null;
        // shortcut: promotion always chooses a queen; add a choice UI for underpromotion.
        board[to.row][to.column] = {
            ...piece,
            type: piece.type === "pawn" && (to.row === 0 || to.row === 7) ? "queen" : piece.type,
            moved: true,
        };
        board[from.row][from.column] = null;
        if (piece.type === "king" && Math.abs(to.column - from.column) === 2) {
            const rookColumn = to.column < from.column ? 0 : 7;
            const rook = board[from.row][rookColumn];
            if (rook) {
                board[from.row][to.column < from.column ? 3 : 5] = { ...rook, moved: true };
                board[from.row][rookColumn] = null;
            }
        }
    }

    private isInCheck(color: PieceColor, board = this.board): boolean {
        const king = board.flatMap((rank, row) =>
            rank.flatMap((piece, column) =>
                piece?.color === color && piece.type === "king" ? [{ column, row }] : [],
            ),
        )[0];
        return king ? this.isSquareAttacked(king, opposite(color), board) : false;
    }

    private isSquareAttacked(square: Square, byColor: PieceColor, board = this.board): boolean {
        for (let row = 0; row < 8; row++) {
            for (let column = 0; column < 8; column++) {
                const piece = board[row][column];
                if (!piece || piece.color !== byColor) continue;
                const dx = square.column - column;
                const dy = square.row - row;
                if (dx === 0 && dy === 0) continue;
                if (
                    piece.type === "pawn" &&
                    Math.abs(dx) === 1 &&
                    dy === (byColor === "white" ? -1 : 1)
                )
                    return true;
                if (piece.type === "knight" && Math.abs(dx) * Math.abs(dy) === 2) return true;
                if (piece.type === "king" && Math.max(Math.abs(dx), Math.abs(dy)) === 1)
                    return true;

                const diagonal = Math.abs(dx) === Math.abs(dy);
                const straight = dx === 0 || dy === 0;
                if (
                    (piece.type === "bishop" && !diagonal) ||
                    (piece.type === "rook" && !straight) ||
                    (piece.type === "queen" && !diagonal && !straight) ||
                    !["bishop", "rook", "queen"].includes(piece.type)
                )
                    continue;
                const steps = Math.max(Math.abs(dx), Math.abs(dy));
                const stepX = Math.sign(dx);
                const stepY = Math.sign(dy);
                let blocked = false;
                for (let step = 1; step < steps; step++) {
                    if (board[row + stepY * step][column + stepX * step]) {
                        blocked = true;
                        break;
                    }
                }
                if (!blocked) return true;
            }
        }
        return false;
    }
}
