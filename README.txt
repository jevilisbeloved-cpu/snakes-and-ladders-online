SNAKES & LADDERS ONLINE

WHAT'S INCLUDED
- Username entry
- Create a room with a six-character room code
- Join a friend's room using their code
- Waiting lobby with live player list and host label
- Host starts the game when at least 2 players have joined
- 2 to 4 players
- Server-authoritative dice, turns, snakes, ladders and win condition
- Browser game that works on desktop and mobile

RUN IT ON YOUR COMPUTER
1. Install Node.js (LTS) from https://nodejs.org/
2. Extract this ZIP.
3. Open a terminal in the extracted "snakes-online" folder.
4. Run: npm install
5. Run: npm start
6. Open http://localhost:3000 in your browser.

LET A FRIEND ON THE SAME WI-FI JOIN
- Find your computer's local IPv4 address.
- Your friend opens http://YOUR-IP-ADDRESS:3000
- Your computer's firewall may ask permission for Node.js. Allow it on your private network.

PLAY WITH FRIENDS OVER THE INTERNET
The server must be hosted on a public Node.js hosting service. Upload this project folder
to a Node.js host that supports long-running apps and WebSockets. Set its start command
to: npm start
Then share the public website URL with your friends. They can enter the same room code.
Do not share your computer's private IP address publicly.

HOW TO PLAY
1. Enter a username.
2. Click Create room.
3. Send the room code to friends.
4. Friends enter their usernames and the code, then click Join room.
5. The host clicks Start game when at least 2 players are in the lobby.
6. Players roll in turn. First to reach exactly tile 100 wins.

NOTES
- This is a small prototype. Rooms exist only while the server is running.
- If the server restarts, active rooms are lost.
- Maximum 4 players per room.
