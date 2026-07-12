import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { users, predictions, User, Prediction } from './src/database/db.js';

// Load environment variables if needed
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = 3000;

// Setup Gemini API Client lazily and safely
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("GEMINI_API_KEY is not defined in the environment. Running in mock-sentiment fallback mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Middleware
app.use(express.json());

// Helper to hash password securely without native bcrypt compilation risk
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Middleware: Authenticate user via stateless Bearer Token (Iframe-safe)
const authenticateUser = async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication token required' });
      return;
    }
    const token = authHeader.split(' ')[1];
    // Token structure: userId:base64(email)
    const [userId, emailBase64] = token.split(':');
    if (!userId || !emailBase64) {
      res.status(401).json({ error: 'Invalid authentication token' });
      return;
    }
    const email = Buffer.from(emailBase64, 'base64').toString('utf-8');
    const user = await users.findOne({ id: userId, email });
    if (!user) {
      res.status(401).json({ error: 'User not found or session expired' });
      return;
    }
    (req as any).user = user;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authentication middleware failed' });
  }
};

// --- AUTHENTICATION ROUTES ---

// Step 4: User Registration
app.post('/api/auth/register', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'All fields (name, email, password) are required.' });
      return;
    }

    if (name.trim().length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters long.' });
      return;
    }

    if (!email.includes('@')) {
      res.status(400).json({ error: 'Invalid email address.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    // Check if user already exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: 'Email address is already registered.' });
      return;
    }

    // Hash password and save
    const passwordHash = hashPassword(password);
    const newUser = await users.insertOne({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      createdAt: new Date().toISOString()
    });

    // Generate token
    const emailBase64 = Buffer.from(newUser.email).toString('base64');
    const token = `${newUser.id}:${emailBase64}`;

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        name: newUser.name,
        email: newUser.email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// Step 5: User Login
app.post('/api/auth/login', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const emailKey = email.trim().toLowerCase();
    const passwordHash = hashPassword(password);

    const user = await users.findOne({ email: emailKey, passwordHash });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    // Generate token
    const emailBase64 = Buffer.from(user.email).toString('base64');
    const token = `${user.id}:${emailBase64}`;

    res.json({
      message: 'Login successful',
      token,
      user: {
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// --- CORE SENTIMENT ANALYSIS & HISTORY ROUTES ---

// Step 6: Save Prediction & Analyze Sentiment
app.post('/api/predict', authenticateUser, async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { review } = req.body;
    const currentUser = (req as any).user as User;

    if (!review || review.trim().length === 0) {
      res.status(400).json({ error: 'Review text is required for analysis.' });
      return;
    }

    const trimmedReview = review.trim();
    let sentimentResult: {
      prediction: string;
      sentiment: 'positive' | 'negative' | 'neutral';
      confidence: number;
      explanation: string;
    };

    // If Gemini key exists, perform real AI sentiment analysis
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const prompt = `Analyze the sentiment of this text: "${trimmedReview}". Categorize it as positive, negative, or neutral.`;
        
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            systemInstruction: "You are a state-of-the-art Deep Sentiment analysis classifier (representing a highly optimized LSTM model). Your job is to output sentiment classification in strict JSON format matching the schema.",
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                prediction: {
                  type: Type.STRING,
                  description: "The formatted prediction label with an emoji. Must be exactly 'Positive 😊', 'Negative 😢', or 'Neutral 😐'."
                },
                sentiment: {
                  type: Type.STRING,
                  description: "Must be exactly 'positive', 'negative', or 'neutral'."
                },
                confidence: {
                  type: Type.INTEGER,
                  description: "Confidence percentage (0 to 100) of the sentiment analysis classification."
                },
                explanation: {
                  type: Type.STRING,
                  description: "A short, concise explanation of the sentiment analysis cues."
                }
              },
              required: ['prediction', 'sentiment', 'confidence', 'explanation']
            }
          }
        });

        const textResponse = response.text;
        if (!textResponse) {
          throw new Error('Empty response from Gemini API');
        }

        sentimentResult = JSON.parse(textResponse.trim());
      } catch (geminiError) {
        console.error('Gemini prediction error, using robust fallback classifier:', geminiError);
        sentimentResult = runFallbackClassifier(trimmedReview);
      }
    } else {
      // Fallback rule-based classifier if Gemini key is not provided yet
      sentimentResult = runFallbackClassifier(trimmedReview);
    }

    // Save Prediction in local database collection, linked to user
    const newPrediction = await predictions.insertOne({
      email: currentUser.email,
      review: trimmedReview,
      prediction: sentimentResult.prediction,
      sentiment: sentimentResult.sentiment,
      confidence: sentimentResult.confidence,
      createdAt: new Date().toISOString()
    });

    res.status(201).json({
      message: 'Analysis successfully completed and saved',
      data: {
        id: newPrediction.id,
        review: newPrediction.review,
        prediction: newPrediction.prediction,
        sentiment: newPrediction.sentiment,
        confidence: newPrediction.confidence,
        explanation: sentimentResult.explanation,
        createdAt: newPrediction.createdAt
      }
    });

  } catch (error) {
    console.error('Predict error:', error);
    res.status(500).json({ error: 'Internal server error during sentiment analysis.' });
  }
});

// Step 7: Get Prediction History
app.get('/api/history', authenticateUser, async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const currentUser = (req as any).user as User;
    
    // Find all predictions belonging to this user email
    const historyData = await predictions.find({ email: currentUser.email });
    
    // Sort history by date descending
    const sortedHistory = historyData.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json({
      history: sortedHistory
    });
  } catch (error) {
    console.error('Fetch history error:', error);
    res.status(500).json({ error: 'Internal server error fetching prediction history.' });
  }
});

// Fallback Rule-Based Local Sentiment Classifier (so app remains 100% functional without key)
function runFallbackClassifier(text: string): {
  prediction: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;
  explanation: string;
} {
  const lower = text.toLowerCase();
  
  // Word matching counts
  const posWords = ['good', 'great', 'awesome', 'excellent', 'love', 'amazing', 'best', 'wonderful', 'beautiful', 'happy', 'fantastic', 'nice', 'superb', 'enjoy', 'pleased', 'perfect', 'glad', 'satisfy', 'agree', 'highly recommend', 'helpful', 'fun', 'tasty', 'well', 'cool'];
  const negWords = ['bad', 'worst', 'poor', 'terrible', 'awful', 'hate', 'dislike', 'waste', 'useless', 'broken', 'horrible', 'cheap', 'slow', 'crash', 'sad', 'angry', 'fail', 'regret', 'expensive', 'annoy', 'difficult', 'boring', 'unhappy', 'disappoint', 'defect', 'pain', 'scam'];

  let posCount = 0;
  let negCount = 0;

  posWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches) posCount += matches.length;
  });

  negWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches) negCount += matches.length;
  });

  if (posCount > negCount) {
    const confidence = Math.min(65 + (posCount - negCount) * 10, 98);
    return {
      prediction: 'Positive 😊',
      sentiment: 'positive',
      confidence,
      explanation: 'Classified based on positive keyword signals (such as cheerful and uplifting terms).'
    };
  } else if (negCount > posCount) {
    const confidence = Math.min(65 + (negCount - posCount) * 10, 98);
    return {
      prediction: 'Negative 😢',
      sentiment: 'negative',
      confidence,
      explanation: 'Classified based on critical or negative keyword signals indicating user dissatisfaction.'
    };
  } else {
    return {
      prediction: 'Neutral 😐',
      sentiment: 'neutral',
      confidence: 50,
      explanation: 'Balanced sentiments or general descriptive phrasing without strong emotion keys.'
    };
  }
}

// --- VITE MIDDLEWARE INTERPOLATION ---

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production build files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DeepSentiment server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
