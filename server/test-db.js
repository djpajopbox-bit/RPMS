
import pool from "./db.js";

async function testConnection() {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time"
    );

    console.log("Supabase connected successfully!");
    console.log(result.rows[0]);

  } catch (error) {
    console.error("Database connection failed:");
    console.error(error.message);

  } finally {
    await pool.end();
  }
}

testConnection();
