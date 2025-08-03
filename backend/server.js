// require('dotenv').config();
// const express = require('express');
// const mongoose = require('mongoose');
// const multer = require('multer');
// const axios = require('axios');
// const cors = require('cors');

// const fs = require('fs');
// const pdfParse = require('pdf-parse');
// const pinecone = require('@pinecone-database/pinecone');

// const Alert = require('./models/Alert');
// const User = require('./models/User');
// const HeatmapData = require('./models/HeatmapData');

// const app = express();
// const upload = multer();

// // Middleware
// app.use(cors());
// app.use(express.json());

// // Connect to MongoDB
// mongoose.connect(process.env.MONGODB_URI, {
//   useNewUrlParser: true,
//   useUnifiedTopology: true
// })
// .then(() => console.log('Connected to MongoDB'))
// .catch(err => console.error('MongoDB connection error:', err));

// // Disease Prediction Endpoint
// app.post('/storeDisease', async (req, res) => {
//   try {
//     const { disease, severity, latitude, longitude } = req.body;
//     if (!latitude || !longitude) {
//       return res.status(400).json({ error: 'Location coordinates are required for high/medium severity cases' });
//     }

//     // If severity is high or medium, create alert and notify users
//     if (severity === 'high' || severity === 'medium') {
      
//       // Create alert in database
//       const alert = new Alert({
//         disease,
//         severity,
//         location: {
//           type: 'Point',
//           coordinates: [parseFloat(longitude), parseFloat(latitude)]
//         },
//         affectedCrop: req.body.cropType || 'unknown'
//       });

//       await alert.save();

//       // Notify nearby users
//       await notifyNearbyUsers(alert);
      
//       // Update heatmap data
//       await updateHeatmapData(disease, severity, [parseFloat(longitude), parseFloat(latitude)]);
//     }

//     res.json(response.data);
//   } catch (error) {
//     console.error('Prediction error:', error);
//     res.status(500).json({ error: 'Failed to process prediction' });
//   }
// });

// // Helper function to notify nearby users
// async function notifyNearbyUsers(alert) {
//   try {
//     // Find users within 2km radius
//     const users = await User.find({
//       location: {
//         $near: {
//           $geometry: {
//             type: "Point",
//             coordinates: alert.location.coordinates
//           },
//           $maxDistance: alert.radius
//         }
//       },
//       // Optional: filter by users who grow the affected crop
//       // crops: alert.affectedCrop 
//     });

//     // Simulate sending notifications (implement actual notification service)
//     const notificationPromises = users.map(async user => {
//       // Here you would integrate with your actual notification service
//       // (email, SMS, push notification, etc.)
//       console.log(`Notifying user ${user.email} about ${alert.disease} outbreak`);
      
//       // Add user to notifiedUsers array in alert
//       alert.notifiedUsers.push(user._id);
//     });

//     await Promise.all(notificationPromises);
//     await alert.save();

//     console.log(`Notified ${users.length} users about disease alert`);
//   } catch (error) {
//     console.error('Error notifying users:', error);
//   }
// }

// // Helper function to update heatmap data
// async function updateHeatmapData(disease, severity, coordinates) {
//   try {
//     // Try to find existing heatmap data point nearby
//     const existingData = await HeatmapData.findOneAndUpdate(
//       {
//         disease,
//         severity,
//         location: {
//           $near: {
//             $geometry: {
//               type: "Point",
//               coordinates
//             },
//             $maxDistance: 100 // 100 meters
//           }
//         }
//       },
//       { $inc: { count: 1 } },
//       { new: true, upsert: true }
//     );

//     if (!existingData) {
//       // Create new heatmap data point
//       const newHeatmapData = new HeatmapData({
//         disease,
//         severity,
//         location: {
//           type: 'Point',
//           coordinates
//         }
//       });
//       await newHeatmapData.save();
//     }
//   } catch (error) {
//     console.error('Error updating heatmap data:', error);
//   }
// }

// // Get alerts endpoint
// app.get('/alerts', async (req, res) => {
//   try {
//     const { latitude, longitude, radius = 2000 } = req.query;
    
//     if (!latitude || !longitude) {
//       return res.status(400).json({ error: 'Location coordinates are required' });
//     }

//     const alerts = await Alert.find({
//       location: {
//         $near: {
//           $geometry: {
//             type: "Point",
//             coordinates: [parseFloat(longitude), parseFloat(latitude)]
//           },
//           $maxDistance: parseFloat(radius)
//         }
//       }
//     }).sort({ timestamp: -1 });

//     res.json(alerts);
//   } catch (error) {
//     console.error('Error fetching alerts:', error);
//     res.status(500).json({ error: 'Failed to fetch alerts' });
//   }
// });

// // Test endpoint without filters
// app.get('/heatmap-all', async (req, res) => {
//   const allData = await HeatmapData.find({});
//   res.json(allData);
// });

// // Get heatmap data endpoint
// app.get('/heatmap', async (req, res) => {
//   try {
//     const { disease, severity } = req.query;
//     const query = {};
    
//     if (disease) query.disease = disease;
//     if (severity) query.severity = severity;

//     const heatmapData = await HeatmapData.find(query);
//     console.log(heatmapData);
    
//     res.json(heatmapData);
//   } catch (error) {
//     console.error('Error fetching heatmap data:', error);
//     res.status(500).json({ error: 'Failed to fetch heatmap data' });
//   }
// });

// app.get('/chatbot', async (req, res) => {
//   try {
    
//   } catch (error) {
    
//   }
// });






// const pineconeClient = new pinecone.Pinecone({
//   apiKey: 'pcsk_5ER3zb_6CoivEncEZMM2fUHSopCaL2tjByoehKgNxAybuYJg4ebRL877djhGqMm9u9X1r', 
// });

// let embedder;

// // Load embedding model once
// async function loadModel() {
//   if (embedder) return;
//   const { pipeline } = await import('@xenova/transformers');
//   embedder = await pipeline('feature-extraction', 'Xenova/all-mpnet-base-v2');
// }

// // Extract text from PDF
// async function extractTextFromPDF(pdfPath) {
//   const dataBuffer = fs.readFileSync(pdfPath);
//   const pdfData = await pdfParse(dataBuffer);
//   return pdfData.text;
// }

// // Store embeddings
// async function storeEmbedding(id, text) {
//   const embedderOutput = await embedder(text, { pooling: 'mean', normalize: true });
//   const vector = Array.isArray(embedderOutput[0]) ? embedderOutput[0] : Array.from(embedderOutput[0]);

//   if (vector.length !== 768) {
//     throw new Error(`Vector dimension mismatch. Expected 768, got ${vector.length}`);
//   }

//   const index = pineconeClient.Index('crop-disesases');
//   await index.upsert([{ id, values: vector, metadata: { text: text.slice(0, 200) } }]);
// }

// // Route: POST /api/process-pdf
// app.post('/process-pdf', upload.single('pdf'), async (req, res) => {
//   try {
//     const file = req.file;
//     const pdfId = req.body.id || `pdf-${Date.now()}`;

//     if (!file) return res.status(400).json({ error: 'No PDF file uploaded' });

//     await loadModel();
//     const text = await extractTextFromPDF(file.path);
//     await storeEmbedding(pdfId, text);

//     // Clean up uploaded file
//     fs.unlinkSync(file.path);

//     res.status(200).json({ message: 'PDF processed and stored', id: pdfId });
//   } catch (error) {
//     console.error('Error processing PDF:', error);
//     res.status(500).json({ error: 'Failed to process PDF' });
//   }
// });

// // Load embedding model
// async function loadModel() {
//   try {
//     console.log('Loading model...');
//     const { pipeline } = await import('@xenova/transformers');
//     embedder = await pipeline('feature-extraction', 'Xenova/all-mpnet-base-v2');
//     console.log('Model loaded successfully');
//   } catch (error) {
//     console.error('Error loading model:', error);
//     throw error;
//   }
// }

// // Extract text from PDF
// async function extractTextFromPDF(pdfPath) {
//   const dataBuffer = fs.readFileSync(pdfPath);
//   const pdfData = await pdfParse(dataBuffer);
//   return pdfData.text;
// }

// // Store embedding in Pinecone
// async function storeEmbedding(id, text) {
//   if (!embedder) throw new Error('Embedder model not loaded');

//   const embedderOutput = await embedder(text, { pooling: 'mean', normalize: true });
//   const vector = Array.isArray(embedderOutput[0]) ? embedderOutput[0] : Array.from(embedderOutput[0]);

//   if (vector.length !== 768) {
//     throw new Error(`Vector dimension mismatch. Expected 768, got ${vector.length}`);
//   }

//   const index = pineconeClient.Index('crop-disesases'); // replace with your index name
//   await index.upsert([{ id: id, values: vector, metadata: { text: text.slice(0, 200) } }]);

//   console.log(`Stored embedding for PDF with ID: ${id}`);
// }

// // API endpoint to handle PDF upload and processing
// app.post('/upload', upload.single('pdf'), async (req, res) => {
//   try {
//     const pdfPath = req.file.path;
//     const fileId = req.body.id || `pdf-${Date.now()}`;

//     await loadModel();
//     const text = await extractTextFromPDF(pdfPath);
//     await storeEmbedding(fileId, text);

//     fs.unlinkSync(pdfPath); // Delete temp file
//     res.status(200).json({ message: 'PDF processed and stored successfully' });
//   } catch (error) {
//     console.error('Error:', error);
//     res.status(500).json({ error: error.message });
//   }
// });







// // Start server
// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });


require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const pinecone = require('@pinecone-database/pinecone');

const Alert = require('./models/Alert');
const User = require('./models/User');
const HeatmapData = require('./models/HeatmapData');

const app = express();
const upload = multer();

app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Initialize Pinecone client
const pineconeClient = new pinecone.Pinecone({
  apiKey: process.env.PINECONE_API_KEY
});
const pineconeIndex = pineconeClient.Index('crop-disesases');

let embedder;

// Load embedding model once
async function loadModel() {
  if (embedder) return;
  const { pipeline } = await import('@xenova/transformers');
  embedder = await pipeline('feature-extraction', 'Xenova/all-mpnet-base-v2');
  console.log('Model loaded successfully');
}

// Extract text from PDF
async function extractTextFromPDF(pdfPath) {
  const dataBuffer = fs.readFileSync(pdfPath);
  const pdfData = await pdfParse(dataBuffer);
  return pdfData.text;
}

// Store embedding in Pinecone
async function storeEmbedding(id, text) {
  const embedderOutput = await embedder(text, { pooling: 'mean', normalize: true });
  const vector = Array.isArray(embedderOutput[0]) ? embedderOutput[0] : Array.from(embedderOutput[0]);

  if (vector.length !== 768) {
    throw new Error(`Vector dimension mismatch. Expected 768, got ${vector.length}`);
  }

  await pineconeIndex.upsert([{ id, values: vector, metadata: { text: text.slice(0, 200) } }]);
  console.log(`Stored embedding for ID: ${id}`);
}

// Retrieve relevant context from Pinecone
async function retrieve(queryText) {
  const embedderOutput = await embedder(queryText, { pooling: 'mean', normalize: true });
  let vector = Array.isArray(embedderOutput[0]) ? embedderOutput[0] : Array.from(embedderOutput[0]);

  const response = await pineconeIndex.query({ vector, topK: 5, includeMetadata: true });
  return response.matches;
}

// Generate response from GROQ
async function generateResponse(context, query) {
  const contextText = context.map(res => res.metadata?.text || '').join('\n\n');

  const prompt = `
You are an expert agricultural assistant helping farmers diagnose and solve crop issues.

Use the information provided in the context below to answer the user's question professionally, clearly, and concisely.

**Guidelines**:
- Do not say “according to this document” or reference the source.
- Only provide direct, helpful, and relevant information.
- If treatment or solution is mentioned, be specific and practical.
- Keep your language friendly but professional.

---CONTEXT---
${contextText}

---QUESTION---
${query}

---ANSWER---
`;

  const response = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama3-70b-8192',
      messages: [{ role: 'user', content: prompt }],
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data.choices[0].message.content.trim();
}


// PDF Upload and Processing Endpoint
app.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    const fileId = req.body.id || `pdf-${Date.now()}`;
    const pdfPath = req.file.path;

    await loadModel();
    const text = await extractTextFromPDF(pdfPath);
    await storeEmbedding(fileId, text);

    fs.unlinkSync(pdfPath);
    res.status(200).json({ message: 'PDF processed and stored successfully' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Disease Prediction Endpoint
app.post('/storeDisease', async (req, res) => {
  try {
    const { disease, severity, latitude, longitude, cropType } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Location coordinates are required' });
    }

    if (severity === 'high' || severity === 'medium') {
      const alert = new Alert({
        disease,
        severity,
        location: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        },
        affectedCrop: cropType || 'unknown'
      });

      await alert.save();
      await notifyNearbyUsers(alert);
      await updateHeatmapData(disease, severity, [parseFloat(longitude), parseFloat(latitude)]);
    }

    res.json({ message: 'Disease stored and alerts processed' });
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ error: 'Failed to process prediction' });
  }
});

// Notify nearby users
async function notifyNearbyUsers(alert) {
  try {
    const users = await User.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: alert.location.coordinates
          },
          $maxDistance: alert.radius || 2000
        }
      }
    });

    const notificationPromises = users.map(async user => {
      console.log(`Notifying user ${user.email} about ${alert.disease} outbreak`);
      alert.notifiedUsers.push(user._id);
    });

    await Promise.all(notificationPromises);
    await alert.save();
  } catch (error) {
    console.error('Error notifying users:', error);
  }
}

// Update heatmap data
async function updateHeatmapData(disease, severity, coordinates) {
  try {
    const existingData = await HeatmapData.findOneAndUpdate(
      {
        disease,
        severity,
        location: {
          $near: {
            $geometry: { type: "Point", coordinates },
            $maxDistance: 100
          }
        }
      },
      { $inc: { count: 1 } },
      { new: true, upsert: true }
    );

    if (!existingData) {
      const newHeatmapData = new HeatmapData({
        disease,
        severity,
        location: { type: 'Point', coordinates }
      });
      await newHeatmapData.save();
    }
  } catch (error) {
    console.error('Error updating heatmap data:', error);
  }
}

// Get alerts endpoint
app.get('/alerts', async (req, res) => {
  try {
    const { latitude, longitude, radius = 2000 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Location coordinates are required' });
    }

    const alerts = await Alert.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseFloat(radius)
        }
      }
    }).sort({ timestamp: -1 });

    res.json(alerts);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Get heatmap data
app.get('/heatmap', async (req, res) => {
  try {
    const { disease, severity } = req.query;
    const query = {};

    if (disease) query.disease = disease;
    if (severity) query.severity = severity;

    const heatmapData = await HeatmapData.find(query);
    res.json(heatmapData);
  } catch (error) {
    console.error('Error fetching heatmap data:', error);
    res.status(500).json({ error: 'Failed to fetch heatmap data' });
  }
});

// All heatmap data
app.get('/heatmap-all', async (req, res) => {
  const allData = await HeatmapData.find({});
  res.json(allData);
});

// Chatbot endpoint
app.post('/chatbot', async (req, res) => {
  const queryText = req.body.query;

  if (!queryText) {
    return res.status(400).json({ error: 'Query is required' });
  }

  try {
    await loadModel();
    const context = await retrieve(queryText);
    const answer = await generateResponse(context, queryText);
    res.json({ answer });
  } catch (error) {
    console.error('Error in chatbot:', error);
    res.status(500).json({ error: 'Failed to generate response' });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
