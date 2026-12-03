/**
 * The web app keeps progress in localStorage. On phones, expo-sqlite provides
 * the same synchronous localStorage API backed by SQLite, so the progress,
 * activity and account code is shared with the web app unchanged.
 * Import this before anything that touches storage.
 */
import 'expo-sqlite/localStorage/install'
