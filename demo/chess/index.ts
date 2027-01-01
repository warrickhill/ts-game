import { Game } from "../../src/index.js"
import { ChessGame, type PieceColor, type PieceType } from "./chess.js"

const CELL_SIZE = 80
const BOARD_TOP = 56
const WIDTH = CELL_SIZE * 8
const HEIGHT = BOARD_TOP + CELL_SIZE * 8 + 52
const PIECES: Record<PieceColor, Record<PieceType, string>> = {
    white: {
        king: "♔",
        queen: "♕",
        rook: "♖",
        bishop: "♗",
        knight: "♘",
        pawn: "♙",
    },
    black: {
        king: "♚",
        queen: "♛",
        rook: "♜",
        bishop: "♝",
        knight: "♞",
        pawn: "♟",
    },
}

const game = new Game({
    width: WIDTH,
    height: HEIGHT,
    title: "Chess",
    fps: 60,
    resizable: true,
})
const chess = new ChessGame()
let wasMouseDown = false

game.run(() => {
    if (game.isKeyDown("escape")) {
        game.close()
        return
    }

    const { width: windowWidth, height: windowHeight } = game.windowSize
    const ctx = game.context
    if (ctx.canvas.width !== windowWidth || ctx.canvas.height !== windowHeight) {
        ctx.canvas.width = windowWidth
        ctx.canvas.height = windowHeight
    }
    const scale = Math.min(windowWidth / WIDTH, windowHeight / HEIGHT)
    const offsetX = (windowWidth - WIDTH * scale) / 2
    const offsetY = (windowHeight - HEIGHT * scale) / 2

    const mouseDown = game.isMouseButtonDown(1)
    if (mouseDown && !wasMouseDown) {
        const column = Math.floor((game.mouse.x - offsetX) / (CELL_SIZE * scale))
        const row = Math.floor(
            ((game.mouse.y - offsetY) / scale - BOARD_TOP) / CELL_SIZE,
        )
        chess.clickSquare(column, row)
    }
    wasMouseDown = mouseDown

    ctx.resetTransform()
    ctx.fillStyle = "#172033"
    ctx.fillRect(0, 0, windowWidth, windowHeight)
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY)
    const status = chess.status
    ctx.fillStyle = "#f4f0e8"
    ctx.font = "20px sans-serif"
    ctx.textAlign = "center"
    const turnText =
        status === "checkmate"
            ? `${chess.turn === "white" ? "Black" : "White"} wins by checkmate`
            : status === "stalemate"
              ? "Draw by stalemate"
              : `${chess.turn === "white" ? "White" : "Black"} to move${status === "check" ? " — check" : ""}`
    ctx.fillText(
        `${turnText}  |  Click a piece, then its destination  |  Esc to quit`,
        WIDTH / 2,
        34,
    )

    const legalMoves = chess.selected ? chess.legalMoves(chess.selected) : []
    for (let row = 0; row < 8; row++) {
        for (let column = 0; column < 8; column++) {
            const x = column * CELL_SIZE
            const y = BOARD_TOP + row * CELL_SIZE
            ctx.fillStyle = (row + column) % 2 === 0 ? "#e8d9b5" : "#6b8065"
            ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)

            if (chess.selected?.column === column && chess.selected.row === row) {
                ctx.fillStyle = "#d7bf59"
                ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)
            }

            if (legalMoves.some((move) => move.column === column && move.row === row)) {
                const occupied = chess.board[row][column] !== null
                ctx.beginPath()
                ctx.arc(x + CELL_SIZE / 2, y + CELL_SIZE / 2, occupied ? 38 : 10, 0, Math.PI * 2)
                ctx.strokeStyle = "#1f6f59"
                ctx.lineWidth = occupied ? 5 : 0
                if (occupied) ctx.stroke()
                else {
                    ctx.fillStyle = "#1f6f59"
                    ctx.fill()
                }
            }

            const piece = chess.board[row][column]
            if (piece) {
                ctx.font = "68px serif"
                ctx.textAlign = "center"
                ctx.textBaseline = "middle"
                ctx.fillStyle = piece.color === "white" ? "#fffaf0" : "#172033"
                ctx.fillText(
                    PIECES[piece.color][piece.type],
                    x + CELL_SIZE / 2,
                    y + CELL_SIZE / 2 + 2,
                )
            }
        }
    }
    ctx.textBaseline = "alphabetic"
})
