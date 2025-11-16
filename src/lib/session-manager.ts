/**
 * Session Persistence Manager
 * Auto-saves and restores app state across page reloads
 */

export interface SessionState {
  roomId?: string;
  username?: string;
  preferredLanguage?: string;
  messages?: any[];
  theme?: 'light' | 'dark';
  lastActivity: number;
}

export class SessionManager {
  private static SESSION_KEY = 'lingobridge_session';
  private static AUTOSAVE_INTERVAL = 5000; // 5 seconds
  private static SESSION_TIMEOUT = 1000 * 60 * 60 * 24; // 24 hours
  private static autosaveTimer: NodeJS.Timeout | null = null;

  /**
   * Save current session state
   */
  static saveSession(state: Partial<SessionState>): void {
    try {
      const existing = this.loadSession();
      const updated: SessionState = {
        ...existing,
        ...state,
        lastActivity: Date.now(),
      };
      
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(updated));
      console.log('✅ Session saved:', updated.roomId);
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  }

  /**
   * Load session state
   */
  static loadSession(): SessionState | null {
    try {
      const stored = localStorage.getItem(this.SESSION_KEY);
      if (!stored) return null;

      const session: SessionState = JSON.parse(stored);
      
      // Check if session expired
      if (Date.now() - session.lastActivity > this.SESSION_TIMEOUT) {
        console.log('⏱️ Session expired, clearing...');
        this.clearSession();
        return null;
      }

      console.log('✅ Session loaded:', session.roomId);
      return session;
    } catch (error) {
      console.error('Failed to load session:', error);
      return null;
    }
  }

  /**
   * Clear session
   */
  static clearSession(): void {
    localStorage.removeItem(this.SESSION_KEY);
    console.log('🗑️ Session cleared');
  }

  /**
   * Start auto-save timer
   */
  static startAutoSave(getState: () => Partial<SessionState>): void {
    if (this.autosaveTimer) {
      clearInterval(this.autosaveTimer);
    }

    this.autosaveTimer = setInterval(() => {
      const state = getState();
      this.saveSession(state);
    }, this.AUTOSAVE_INTERVAL);

    console.log('🔄 Auto-save enabled (every 5s)');
  }

  /**
   * Stop auto-save timer
   */
  static stopAutoSave(): void {
    if (this.autosaveTimer) {
      clearInterval(this.autosaveTimer);
      this.autosaveTimer = null;
      console.log('⏸️ Auto-save disabled');
    }
  }

  /**
   * Check if session can be restored
   */
  static canRestore(): boolean {
    const session = this.loadSession();
    return session !== null && !!session.roomId;
  }

  /**
   * Get session info for display
   */
  static getSessionInfo(): {
    exists: boolean;
    roomId?: string;
    lastActivity?: Date;
    isExpired: boolean;
  } {
    const session = this.loadSession();
    
    if (!session) {
      return { exists: false, isExpired: true };
    }

    const isExpired = Date.now() - session.lastActivity > this.SESSION_TIMEOUT;

    return {
      exists: true,
      roomId: session.roomId,
      lastActivity: new Date(session.lastActivity),
      isExpired,
    };
  }

  /**
   * Export session for backup
   */
  static exportSession(): string | null {
    const session = this.loadSession();
    if (!session) return null;
    return JSON.stringify(session, null, 2);
  }

  /**
   * Import session from backup
   */
  static importSession(jsonString: string): boolean {
    try {
      const session: SessionState = JSON.parse(jsonString);
      
      // Validate required fields
      if (!session.roomId || !session.username) {
        throw new Error('Invalid session format');
      }

      this.saveSession(session);
      return true;
    } catch (error) {
      console.error('Failed to import session:', error);
      return false;
    }
  }
}

/**
 * React hook for session management
 */
export function useSessionPersistence() {
  const saveSession = (state: Partial<SessionState>) => {
    SessionManager.saveSession(state);
  };

  const loadSession = () => {
    return SessionManager.loadSession();
  };

  const clearSession = () => {
    SessionManager.clearSession();
  };

  const canRestore = () => {
    return SessionManager.canRestore();
  };

  return {
    saveSession,
    loadSession,
    clearSession,
    canRestore,
    sessionInfo: SessionManager.getSessionInfo(),
  };
}
