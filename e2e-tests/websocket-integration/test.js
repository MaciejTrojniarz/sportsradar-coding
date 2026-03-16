// websocket-client.mjs
import {io} from "socket.io-client";

// This async function will create the simulation and then start the WebSocket client.
async function run() {
    try {
// Step 1: Create the simulation via POST request
        console.log("Creating simulation...");
        const response = await fetch("http://localhost:3000/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({name: "WebSocketTestSim"}),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const simulation = await response.json();
        const simulationId = simulation.id;
        console.log(`Simulation created successfully. ID: ${simulationId}`);

        // Step 2: Connect to the WebSocket with the new simulationId
        const socket = io("ws://localhost:3000/simulation");

        socket.on("connect", () => {
            console.log("Connected to WebSocket server.");
            socket.emit("subscribe", {simulationId});
            console.log(`Subscribed to simulation ${simulationId}`);
        });

        socket.on("simulation:state", (data) => {
            console.log("\n--- SIMULATION STATE ---");
            console.log(data);
        });

        socket.on("goal:scored", (data) => {
            console.log("\n--- GOAL SCORED! ---");
            console.log(data);
        });

        socket.on("disconnect", () => {
            console.log("\nDisconnected.");
        });

        socket.on("connect_error", (err) => {
            console.error("Connection error:", err.message);
        });

    } catch (error) {
        console.error("An error occurred:", error.message);
    }
}

// Run the main function
run().then(() => {
});

setTimeout(() => {
        console.log(`\nAutoclosing script after 10 seconds.`);
        process.exit(0); // Exit successfully
    }, 10 * 1000
)
