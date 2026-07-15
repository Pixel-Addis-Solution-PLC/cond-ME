const { AppDataSource } = require("./dist/data-source");
const app = require("./dist/app").default;

// Initialize database connection
AppDataSource.initialize()
    .then(() => {
        console.log("Data Source has been initialized!");
    })
    .catch((err) => {
        console.error("Error during Data Source initialization", err);
    });

// Export the app for Passenger
module.exports = app;
