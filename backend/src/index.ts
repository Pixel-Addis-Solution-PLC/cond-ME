import { AppDataSource } from "./data-source";
import app from "./app";
import { startNotificationScheduler } from "./services/notificationScheduler";

const PORT = process.env.PORT || 3000;

AppDataSource.initialize()
  .then(() => {
    console.log("Data Source has been initialized!");

    // Start the activity deadline email notification scheduler
    startNotificationScheduler().catch((err) => {
      console.error("[Notifications] Scheduler failed to start:", err);
    });

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
    startNotificationScheduler().catch((err) => {
      console.error("[Notifications] Scheduler failed to start:", err);
    });
  })
  .catch((err) => {
    console.error("Error during Data Source initialization", err);
  });
