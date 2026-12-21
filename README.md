# GambarYuk

A draw-and-guess party game for friends, with a chunky retro toy look.
One player draws a secret Indonesian word, everyone else races to guess it
in chat. Faster guesses earn more points, and the drawing turn rotates
every round.

**Play:** https://coret-psi.vercel.app

## How to play

1. Enter your name, dress up your character, and create a room.
2. Share the room code or invite link with your friends.
3. The host picks the number of rounds and drawing time, then starts.
4. The drawer chooses 1 of 3 secret words (Indonesian categories: warteg food,
   animals, boarding-house items, professions, places, everyday things).
5. Everyone else guesses in chat. Letter hints appear as time runs out.
6. After the last round, the highest score wins the podium.

## Run it locally

```bash
npm install
npm run dev
```

The game needs a Firebase project with **Anonymous Authentication** and a
**Realtime Database**. Copy `.env.example` to `.env.local` and fill in your
web app config, then publish `database.rules.json` as the database rules.
The rules keep the secret word readable only by the host and the current
drawer, and guesses readable only by the host.

For local testing without a real project, run the Firebase emulators
(auth + database) and build with `VITE_FIREBASE_EMULATOR=1`.

## Tests

```bash
npm test
```

Covers guess matching, scoring, letter hints, turn rotation, character
codes (including old saved avatars), and the word bank.
