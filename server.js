const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cron = require('node-cron');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));



app.use(cors());
app.use(express.json());
app.use(express.static('public'));


const TELANGANA_DISTRICTS = [
  'Adilabad', 'Bhadradri Kothagudem', 'Hyderabad', 'Jagtial', 'Jangaon',
  'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar',
  'Khammam', 'Komaram Bheem', 'Mahabubabad', 'Mahbubnagar', 'Mancherial',
  'Medak', 'Medchal-Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Nalgonda',
  'Narayanpet', 'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla',
  'Rangareddy', 'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad',
  'Wanaparthy', 'Warangal Rural', 'Warangal Urban', 'Yadadri Bhuvanagiri'
];


const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.error('❌ Database error:', err);
  } else {
    console.log('✅ Connected to SQLite database');
    initializeDatabase();
  }
});


function generateMockData(district) {
  const months = ['2024-10', '2024-11', '2024-12', '2025-01', '2025-02', '2025-03', 
                  '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2025-09'];
  
  months.forEach(month => {
    const data = {
      district: district,
      month: month,
      households: Math.floor(Math.random() * 50000) + 30000,
      job_cards: Math.floor(Math.random() * 80000) + 50000,
      expenditure: Math.floor(Math.random() * 500) + 200,
      completion: Math.floor(Math.random() * 30) + 65
    };

    db.run(
      `INSERT OR REPLACE INTO district_data 
       (district, month, households, job_cards, expenditure, completion) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.district, data.month, data.households, data.job_cards, data.expenditure, data.completion],
      (err) => {
        if (err) console.error('Insert error:', err);
      }
    );
  });
}


function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS district_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      district TEXT NOT NULL,
      month TEXT NOT NULL,
      households INTEGER,
      job_cards INTEGER,
      expenditure REAL,
      completion INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(district, month)
    )
  `, (err) => {
    if (err) {
      console.error('❌ Table creation error:', err);
    } else {
      console.log('✅ Table created/verified');

      TELANGANA_DISTRICTS.forEach(district => {
        generateMockData(district);
      });
      console.log('✅ Initial data loaded for all districts');
    }
  });
}


app.get('/api/districts', (req, res) => {
  res.json({ districts: TELANGANA_DISTRICTS });
});

app.get('/api/district/:name', (req, res) => {
  const district = req.params.name;
  
  db.all(
    `SELECT * FROM district_data 
     WHERE district = ? 
     ORDER BY month DESC 
     LIMIT 12`,
    [district],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      if (rows.length === 0) {
        res.status(404).json({ error: 'District not found' });
        return;
      }

   
      db.get(
        `SELECT AVG(completion) as avg_completion 
         FROM district_data 
         WHERE month = (SELECT MAX(month) FROM district_data)`,
        (err, stateAvg) => {
          const latestData = rows[0];
          const monthlyTrend = rows.reverse().map(row => ({
            month: row.month.split('-')[1],
            households: row.households,
            expenditure: row.expenditure
          }));

          res.json({
            district: district,
            currentMonth: {
              households: latestData.households,
              jobCards: latestData.job_cards,
              expenditure: latestData.expenditure,
              completion: latestData.completion
            },
            monthlyTrend: monthlyTrend,
            comparison: {
              district: latestData.completion,
              state: Math.round(stateAvg?.avg_completion || 75)
            }
          });
        }
      );
    }
  );
});


cron.schedule('0 2 * * *', () => {
  console.log('🔄 Running daily data update...');
  TELANGANA_DISTRICTS.forEach(district => generateMockData(district));
});


app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api/districts`);
  console.log(`🌐 Open in browser: http://localhost:${PORT}`);
});