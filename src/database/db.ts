import fs from 'fs';
import path from 'path';

// Local JSON-based database path
const DB_FILE_PATH = path.join(process.cwd(), 'data', 'db.json');

// Interface structures
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface Prediction {
  id: string;
  email: string;
  review: string;
  prediction: string; // "Positive 😊" or "Negative 😢" or "Neutral 😐"
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number; // 0 to 100
  createdAt: string;
}

interface DatabaseSchema {
  users: User[];
  predictions: Prediction[];
}

class Collection<T extends { id: string }> {
  private name: keyof DatabaseSchema;
  private db: Database;

  constructor(name: keyof DatabaseSchema, db: Database) {
    this.name = name;
    this.db = db;
  }

  private getData(): T[] {
    return this.db.read()[this.name] as unknown as T[];
  }

  private saveData(data: T[]): void {
    const fullDb = this.db.read();
    (fullDb as any)[this.name] = data;
    this.db.write(fullDb);
  }

  async insertOne(doc: Omit<T, 'id'>): Promise<T> {
    const id = Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    const newDoc = { ...doc, id } as T;
    const currentData = this.getData();
    currentData.push(newDoc);
    this.saveData(currentData);
    return newDoc;
  }

  async findOne(query: Partial<T>): Promise<T | null> {
    const currentData = this.getData();
    const found = currentData.find((item) => {
      return Object.entries(query).every(([key, value]) => (item as any)[key] === value);
    });
    return found || null;
  }

  async find(query: Partial<T>): Promise<T[]> {
    const currentData = this.getData();
    return currentData.filter((item) => {
      return Object.entries(query).every(([key, value]) => (item as any)[key] === value);
    });
  }
}

class Database {
  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE_PATH)) {
      const initialSchema: DatabaseSchema = {
        users: [],
        predictions: [],
      };
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initialSchema, null, 2), 'utf-8');
    }
  }

  read(): DatabaseSchema {
    try {
      this.initialize();
      const content = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      return JSON.parse(content) as DatabaseSchema;
    } catch (e) {
      console.error("Error reading database file, resetting to initial", e);
      return { users: [], predictions: [] };
    }
  }

  write(data: DatabaseSchema): void {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error("Error writing database file", e);
    }
  }
}

// Instantiate database
const dbInstance = new Database();

// Export emulated MongoDB collections
export const users = new Collection<User>('users', dbInstance);
export const predictions = new Collection<Prediction>('predictions', dbInstance);
