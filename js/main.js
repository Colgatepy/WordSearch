document.addEventListener("DOMContentLoaded", async () => {

    const puzzleStartDate = "2026-12-06";
    const puzzleFile = "data/puzzles.json";
    const msPerDay = 86400000;

    const modalStat = document.getElementById("statModal");
    const modalHelp = document.getElementById("helpModal");
    const modalLegend = document.getElementById("word-container");
    const btnStat = document.getElementById("btnStat");
    const btnHelp = document.getElementById("btnHelp");
    const btnLegend = document.getElementById("btnLegend");
    const closeWordList = document.getElementById("closeWordList");
    const statClose = modalStat.querySelector(".close");
    const helpClose = modalHelp.querySelector(".close");
    const btnShare = document.getElementById("btnShare");
    const shareStatus = document.getElementById("shareStatus");

    const titleFlipTiles = document.querySelectorAll(".flip-tile");
    titleFlipTiles.forEach(tile => {
        tile.setAttribute("aria-pressed", "false");
        tile.addEventListener("click", function() {
            this.classList.toggle("is-flipped");
            const isFlipped = this.classList.contains("is-flipped");
            this.setAttribute("aria-pressed", String(isFlipped));
        });
    });

    btnStat.addEventListener("click", () => {
        modalStat.style.display = "block";
    });

    btnHelp.addEventListener("click", () => {
        modalHelp.style.display = "block";
    });

    statClose.addEventListener("click", () => {
        modalStat.style.display = "none";
    });

    helpClose.addEventListener("click", () => {
        modalHelp.style.display = "none";
    });

    btnLegend.addEventListener("click", () => {
        const isHidden =
            window.getComputedStyle(modalLegend).display === "none";
        modalLegend.style.display = isHidden ? "flex" : "none";

    });
    closeWordList.addEventListener("click", () => {
        modalLegend.style.display = "none";
    });

    window.addEventListener("click", event => {
        if (event.target === modalStat) {
            modalStat.style.display = "none";
        }
        if (event.target === modalHelp) {
            modalHelp.style.display = "none";
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            modalStat.style.display = "none";
            modalHelp.style.display = "none";
            modalLegend.style.display = "none";
        }
    });

    function getLocalDateString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }


    function getPuzzleIndex(startDate, currentDate) {
        const start = Date.parse(startDate + "T00:00:00Z");
        const today = Date.parse(currentDate + "T00:00:00Z");
        return Math.floor((today - start) / msPerDay);
    }

    const stateDate = getLocalDateString();
    const dateRotate = getPuzzleIndex(
        puzzleStartDate,
        stateDate
    );

    const puzzleNumber = dateRotate + 1;

    async function loadPuzzles() {
        const response = await fetch(puzzleFile, {
            cache: "no-cache"
        });
        if (!response.ok) {
            throw new Error(
                `Unable to load puzzle file: HTTP ${response.status}`
            );
        }
        const puzzles = await response.json();
        if (!Array.isArray(puzzles)) {
            throw new Error(
                "The puzzle JSON must contain an array of puzzle objects."
            );
        }
        return puzzles;
    }

    function validatePuzzle(puzzle) {
        if (
            !puzzle ||
            !Number.isInteger(puzzle.id) ||
            puzzle.id < 1
        ) {
            throw new Error("Invalid puzzle ID.");
        }
        if (
            !Array.isArray(puzzle.mainBoard) ||
            puzzle.mainBoard.length !== 64
        ) {
            throw new Error(
                `Puzzle ${puzzle.id}: mainBoard must contain 64 letters.`
            );
        }
        if (
            !Array.isArray(puzzle.backBoard) ||
            puzzle.backBoard.length !== 64
        ) {
            throw new Error(
                `Puzzle ${puzzle.id}: backBoard must contain 64 letters.`
            );
        }

        for (const board of [puzzle.mainBoard, puzzle.backBoard]) {
            if (
                !board.every(letter =>
                    typeof letter === "string" &&
                    /^[a-z]$/i.test(letter)
                )
            ) {
                throw new Error(
                    `Puzzle ${puzzle.id}: Board entries must be single letters.`
                );
            }
        }
        if (
            !puzzle.words ||
            typeof puzzle.words !== "object" ||
            Array.isArray(puzzle.words) ||
            Object.keys(puzzle.words).length !== 5
        ) {
            throw new Error(
                `Puzzle ${puzzle.id}: Exactly five words are required.`
            );
        }

        for (const [word, coordinates] of Object.entries(puzzle.words)) {
            if (
                !Array.isArray(coordinates) ||
                coordinates.length !== word.length
            ) {
                throw new Error(
                    `Puzzle ${puzzle.id}: Invalid coordinates for "${word}".`
                );
            }
            if (
                !coordinates.every(tileId =>
                    Number.isInteger(tileId) &&
                    tileId >= 1 &&
                    tileId <= 64
                )
            ) {
                throw new Error(
                    `Puzzle ${puzzle.id}: Invalid tile coordinates for "${word}".`
                );
            }
        }
        if (!Array.isArray(puzzle.flippedTiles)) {
            throw new Error(
                `Puzzle ${puzzle.id}: flippedTiles must be an array.`
            );
        }
        if (
            !puzzle.flippedTiles.every(tileId =>
                Number.isInteger(tileId) &&
                tileId >= 1 &&
                tileId <= 64
            )
        ) {
            throw new Error(
                `Puzzle ${puzzle.id}: Invalid initially flipped tile.`
            );
        }
        if (
            new Set(puzzle.flippedTiles).size !==
            puzzle.flippedTiles.length
        ) {
            throw new Error(
                `Puzzle ${puzzle.id}: Duplicate initially flipped tiles.`
            );
        }
        return true;
    }

    let todayPuzzle;

    try {
        if (puzzleNumber < 1) {
            throw new Error("The puzzle start date has not been reached.");
        }
        const fullList = await loadPuzzles();
        todayPuzzle = fullList.find(
            puzzle => puzzle.id === puzzleNumber
        );
        if (!todayPuzzle) {
            throw new Error(
                `Puzzle ${puzzleNumber} was not found in ${puzzleFile}.`
            );
        }
        validatePuzzle(todayPuzzle);

    } catch (error) {
        console.error("Puzzle initialization failed:", error);
        const board = document.getElementById("board");
        board.textContent =
            "Today's puzzle is unavailable. Please try again later.";
        board.style.color = "gainsboro";
        board.style.display = "flex";
        board.style.justifyContent = "center";
        board.style.alignItems = "center";
        board.style.textAlign = "center";
        btnShare.disabled = true;
        return;
    }

    const wordList = todayPuzzle.words;
    const mainBoard = todayPuzzle.mainBoard;
    const backBoard = todayPuzzle.backBoard;
    const flippedTiles = todayPuzzle.flippedTiles;
    const dailyWords = Object.keys(wordList);
    const totalWords = dailyWords.length;

    let flippedCount = 0;
    let foundWords = 0;
    let attemptedWords = 0;
    let currentLetter = 1;
    let guessArr = [];
    let boardState = Array(64).fill(1);
    let dailyStats = {
        flips: 0,
        attempts: 0,
        found: 0,
        green: [],
        words: []
    };

    function createSquares() {
        const gameBoard = document.getElementById("board");
        gameBoard.innerHTML = "";
        for (let index = 0; index < 64; index++) {
            const square = document.createElement("div");
            square.classList.add("square");
            square.id = String(index + 1);
            square.setAttribute("tabindex", "0");
            square.setAttribute("role", "button");
            square.setAttribute(
                "aria-label",
                `Flip tile ${index + 1}`
            );
            const inner = document.createElement("div");
            inner.classList.add("square-inner");
            const front = document.createElement("div");
            front.classList.add("square-front");
            const back = document.createElement("div");
            back.classList.add("square-back");
            front.textContent = mainBoard[index];
            back.textContent = backBoard[index];
            inner.appendChild(front);
            inner.appendChild(back);
            square.appendChild(inner);
            gameBoard.appendChild(square);
        }
    }

    function initialFlips(tiles) {
        tiles.forEach(tileId => {
            const index = tileId - 1;
            boardState[index] = -1;
            const square = document.getElementById(String(tileId));
            square.classList.add("is-flipped");
        });
    }

    function restoreBoard() {
        for (let index = 0; index < 64; index++) {
            const square = document.getElementById(String(index + 1));
            square.classList.toggle(
                "is-flipped",
                boardState[index] < 0
            );
        }

        dailyStats.green.forEach(tileId => {
            const square = document.getElementById(String(tileId));
            if (square) {
                square.classList.add("is-found");
            }
        });
    }

    function fillWordList(words) {
        for (let i = 0; i < words.length; i++) {
            const wordElement =
                document.getElementById("word" + (i + 1));
            if (wordElement) {
                wordElement.textContent = words[i];
                wordElement.classList.remove("completed");
            }
        }
    }


    function markWordCompleted(foundWord) {
        for (let j = 1; j <= totalWords; j++) {
            const wordElement = document.getElementById("word" + j);
            if (
                wordElement &&
                wordElement.textContent.trim().toLowerCase() ===
                foundWord.trim().toLowerCase()
            ) {
                wordElement.classList.add("completed");
            }
        }
    }

    function restoreCompletedWords() {
        dailyStats.words.forEach(word => {
            markWordCompleted(word);
        });
    }

    function getCurrentBoard() {
        const currentBoard = [];
        for (let i = 1; i <= 64; i++) {
            const square = document.getElementById(String(i));
            const isFlipped = boardState[i - 1] < 0;
            const visibleFace = isFlipped
                ? square.querySelector(".square-back")
                : square.querySelector(".square-front");
            currentBoard.push(
                visibleFace.textContent.toLowerCase()
            );
        }
        return currentBoard;
    }

    function checkEntry(word) {
        const enteredWord = word.join("").toLowerCase();
        const coordinates = wordList[enteredWord];
        if (!coordinates) {
            return false;
        }
        const currentBoard = getCurrentBoard();
        const boardWord = coordinates
            .map(tileId => currentBoard[tileId - 1])
            .join("")
            .toLowerCase();
        return boardWord === enteredWord;

    }

    function updateDailyCounters() {
        document.getElementById("countFlips").textContent =
            "Tiles Flipped: " + flippedCount;
        document.getElementById("wordsFound").textContent =
            "Words Found: " + foundWords;
        document.getElementById("wordsTried").textContent =
            "Words Tried: " + attemptedWords;
        updateShareButton();
    }

    function pushDaily() {
        localStorage.setItem(
            "dailyStats",
            JSON.stringify(dailyStats)
        );
    }

    function setStats(flipped, targetflips, attempts, words, games) {
        localStorage.setItem("flipped", flipped);
        localStorage.setItem("targetflips", targetflips);
        localStorage.setItem("attempts", attempts);
        localStorage.setItem("words", words);
        localStorage.setItem("games", games);
    }


    function totalStats() {
        const games = Number(localStorage.games || 0);
        const flips = Number(localStorage.flipped || 0);
        const targetFlips = Number(localStorage.targetflips || 0);
        const attempts = Number(localStorage.attempts || 0);
        const words = Number(localStorage.words || 0);
        document.getElementById("totalGames").textContent =
            "Games played: " + games;
        document.getElementById("totalFlips").textContent =
            "Flips: " + flips +
            " out of " + targetFlips +
            " necessary flips";
        document.getElementById("totalAttempts").textContent =
            "Word attempts: " + attempts;
        document.getElementById("totalFound").textContent =
            "Words found: " + words +
            " out of " + (games * totalWords);
    }

    function generateShareText() {

        const flips = dailyStats.flips;
        const target = flippedTiles.length;
        const attempts = dailyStats.attempts;

        // Fixed graphic: does not reveal puzzle locations.

        const pattern = [
            "01111",
            "00001",
            "00111",
            "00001",
            "11100"
        ];

        const graphic = pattern.map(row =>
            [...row].map(tile =>
                tile === "1" ? "🟩" : "⬛"
            ).join("")
        ).join("\n");

        return [
            `FLIP SEARCH #${todayPuzzle.id}`,
            "",
            graphic,
            "",
            `${flips} flips / ${target} target`,
            `${foundWords}/${totalWords} words`,
            `${attempts} attempts`
        ].join("\n");
    }

    function updateShareButton() {
        btnShare.disabled = foundWords !== totalWords;
    }

    btnShare.addEventListener("click", async function() {
        if (foundWords !== totalWords) {
            return;
        }
        const shareText = generateShareText();
        shareStatus.textContent = "";
        try {
            if (navigator.share) {
                await navigator.share({
                    text: shareText
                });
                shareStatus.textContent = "Results shared!";
            } else {
                await navigator.clipboard.writeText(shareText);
                shareStatus.textContent = "Results copied!";
            }

        } catch (error) {
            if (error.name === "AbortError") {
                return;
            }
            try {
                await navigator.clipboard.writeText(shareText);
                shareStatus.textContent = "Results copied!";
            } catch (clipboardError) {
                shareStatus.textContent =
                    "Unable to share results.";
                console.error("Sharing failed:", clipboardError);
            }
        }
    });

    function clearTextEntry() {
        for (let i = 1; i <= 8; i++) {
            document.getElementById("text" + i).textContent = "";
        }
        currentLetter = 1;
        guessArr = [];
    }

    function completeWord(foundWord) {
        const coordinates = wordList[foundWord];
        dailyStats.words.push(foundWord);
        coordinates.forEach(tileId => {
            const square = document.getElementById(String(tileId));
            square.classList.add("is-found");
            if (!dailyStats.green.includes(String(tileId))) {
                dailyStats.green.push(String(tileId));
            }
        });

        markWordCompleted(foundWord);

        foundWords++;
        dailyStats.found++;

        if (foundWords === totalWords) {

            document.getElementById("modalHeader").textContent =
                "You Won!";

            const completedPuzzleKey =
                `completedPuzzle_${todayPuzzle.id}`;

            if (localStorage.getItem(completedPuzzleKey) !== "true") {
                setStats(
                    flippedCount + Number(localStorage.flipped || 0),
                    flippedTiles.length +
                        Number(localStorage.targetflips || 0),
                    attemptedWords +
                        Number(localStorage.attempts || 0),
                    Number(localStorage.words || 0) + totalWords,
                    Number(localStorage.games || 0) + 1
                );
                localStorage.setItem(
                    completedPuzzleKey,
                    "true"
                );
            }
            localStorage.setItem(
                "boardState",
                JSON.stringify(boardState)
            );
            modalStat.style.display = "block";
        }
    }

    function letterEntry(letter) {
        if (foundWords >= totalWords) {
            return;
        }
        if (letter === "del") {
            if (currentLetter === 1) {
                return;
            }
            currentLetter--;
            guessArr.pop();
            document.getElementById(
                "text" + currentLetter
            ).textContent = "";
            return;
        }

        if (letter === "enter") {
            if (guessArr.length === 0) {
                return;
            }
            attemptedWords++;
            dailyStats.attempts++;
            const enteredWord = guessArr.join("").toLowerCase();
            const alreadyFound =
                dailyStats.words.includes(enteredWord);
            const wordFound =
                !alreadyFound && checkEntry(guessArr);
            if (wordFound) {
                completeWord(enteredWord);
            }
            clearTextEntry();
            updateDailyCounters();
            pushDaily();
            totalStats();
            return;
        }

        if (guessArr.length < 8) {
            const currentSpace =
                document.getElementById("text" + currentLetter);
            guessArr.push(letter.toLowerCase());
            currentSpace.textContent = letter;
            currentLetter++;
        }
    }

    function flipSquare(square) {

        const boardId = Number(square.id) - 1;
        if (square.classList.contains("is-found")) {
            return;
        }
        if (foundWords >= totalWords) {
            return;
        }
        boardState[boardId] *= -1;
        square.classList.toggle(
            "is-flipped",
            boardState[boardId] < 0
        );
        flippedCount++;
        dailyStats.flips++;
        updateDailyCounters();
        localStorage.setItem(
            "boardState",
            JSON.stringify(boardState)
        );
        pushDaily();
        totalStats();

    }

    createSquares();
    fillWordList(dailyWords);

    const hasSavedGame =
        localStorage.getItem("stateDate") === stateDate &&
        localStorage.getItem("puzzleNumber") === String(todayPuzzle.id) &&
        localStorage.getItem("boardState") !== null &&
        localStorage.getItem("dailyStats") !== null;

    if (hasSavedGame) {
        try {
            const savedBoard = JSON.parse(
                localStorage.getItem("boardState")
            );
            const savedStats = JSON.parse(
                localStorage.getItem("dailyStats")
            );
            if (
                !savedBoard ||
                !savedStats ||
                !Array.isArray(savedStats.words) ||
                !Array.isArray(savedStats.green)
            ) {
                throw new Error("Invalid saved game state.");
            }
            boardState = Array.from(
                { length: 64 },
                (_, index) => savedBoard[index] ?? 1
            );
            dailyStats = savedStats;
            flippedCount = Number(dailyStats.flips || 0);
            foundWords = Number(dailyStats.found || 0);
            attemptedWords = Number(dailyStats.attempts || 0);
            restoreBoard();
            restoreCompletedWords();

        } catch (error) {

            console.warn(
                "Saved game could not be restored. Starting fresh.",
                error
            );

            boardState = Array(64).fill(1);
            dailyStats = {
                flips: 0,
                attempts: 0,
                found: 0,
                green: [],
                words: []
            };
            initialFlips(flippedTiles);
            localStorage.setItem(
                "boardState",
                JSON.stringify(boardState)
            );
            pushDaily();
        }

    } else {
        initialFlips(flippedTiles);
        localStorage.setItem(
            "stateDate",
            stateDate
        );
        localStorage.setItem(
            "puzzleNumber",
            String(todayPuzzle.id)
        );
        localStorage.setItem(
            "boardState",
            JSON.stringify(boardState)
        );
        pushDaily();
    }

    updateDailyCounters();

    document.querySelectorAll(".keyboard-row button").forEach(key => {
        key.addEventListener("click", function() {
            const letter = this.getAttribute("data-key");
            letterEntry(letter);
        });

    });

    document.querySelectorAll(".square").forEach(square => {

        square.addEventListener("click", function() {
            flipSquare(this);
        });

        square.addEventListener("keydown", function(event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                flipSquare(this);
            }

        });

    });

    if (!localStorage.getItem("notFirstVisit")) {

        modalHelp.style.display = "block";
        localStorage.setItem("notFirstVisit", "true");

        // Initialize lifetime statistics only if absent.

        const lifetimeKeys = [
            "flipped",
            "targetflips",
            "attempts",
            "words",
            "games"
        ];

        lifetimeKeys.forEach(key => {
            if (localStorage.getItem(key) === null) {
                localStorage.setItem(key, "0");
            }
        });

    }

    if (foundWords === totalWords) {
        document.getElementById("modalHeader").textContent =
            "You Won!";
        modalStat.style.display = "block";
    }

    totalStats();

});
