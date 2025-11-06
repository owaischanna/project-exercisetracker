// index.js
// where your node app starts

// init project
require('dotenv').config();
var express = require('express');
var app = express();

// enable CORS
var cors = require('cors');
app.use(cors({ optionsSuccessStatus: 200 })); 

// Middleware to parse POST request data
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// http://expressjs.com/en/starter/static-files.html
app.use(express.static('public'));

// --------------------------------------------------------------------------
// IN-MEMORY STORAGE (Simulating a database)
// Data is reset every time the server restarts.
// --------------------------------------------------------------------------
const users = [];
const exercises = [];
let userIdCounter = 1;
let exerciseIdCounter = 1;

// Helper function to generate mock MongoDB-style IDs
const generateId = (prefix) => `${prefix}-${userIdCounter++}`;
const generateExerciseId = () => `ex-${exerciseIdCounter++}`;

// http://expressjs.com/en/starter/basic-routing.html
app.get('/', function (req, res) {
  res.sendFile(__dirname + '/views/index.html');
});

// --------------------------------------------------------------------------
// ENDPOINT 1: Create a New User
// POST /api/users
// --------------------------------------------------------------------------
app.post('/api/users', function (req, res) {
  const username = req.body.username;

  if (!username) {
    return res.json({ error: 'Username is required' });
  }

  const newUser = {
    username: username,
    _id: generateId('fcc')
  };

  users.push(newUser);

  res.json(newUser);
});

// --------------------------------------------------------------------------
// ENDPOINT 2: Get All Users
// GET /api/users
// --------------------------------------------------------------------------
app.get('/api/users', function (req, res) {
  // Return all users, mapping to ensure only _id and username are returned
  const allUsers = users.map(user => ({
    username: user.username,
    _id: user._id
  }));

  res.json(allUsers);
});


// --------------------------------------------------------------------------
// ENDPOINT 3: Add Exercise
// POST /api/users/:_id/exercises
// --------------------------------------------------------------------------
app.post('/api/users/:_id/exercises', function (req, res) {
  const userId = req.params._id;
  const { description, duration, date } = req.body;
  
  const user = users.find(u => u._id === userId);

  if (!user) {
    return res.json({ error: 'User not found' });
  }

  // Input Validation
  const durationNum = parseInt(duration);

  if (!description) {
    return res.json({ error: 'Description is required' });
  }
  if (isNaN(durationNum) || durationNum <= 0) {
    return res.json({ error: 'Duration must be a positive number' });
  }

  // Date Handling
  let exerciseDate;
  if (date) {
    exerciseDate = new Date(date);
  } else {
    exerciseDate = new Date(); // Today's date
  }

  // Check for valid date object
  if (isNaN(exerciseDate.getTime())) {
    return res.json({ error: 'Invalid date format. Try YYYY-MM-DD.' });
  }

  const newExercise = {
    _id: user._id, // The user's ID
    username: user.username,
    date: exerciseDate.toDateString(), // Formatted date string
    duration: durationNum,
    description: description,
    exerciseId: generateExerciseId() // Unique ID for the exercise itself (for internal tracking)
  };

  exercises.push(newExercise);

  // Return the exercise object (excluding the internal exerciseId)
  res.json({
    _id: newExercise._id,
    username: newExercise.username,
    date: newExercise.date,
    duration: newExercise.duration,
    description: newExercise.description,
  });
});


// --------------------------------------------------------------------------
// ENDPOINT 4: Get User's Exercise Log
// GET /api/users/:_id/logs?from=...&to=...&limit=...
// --------------------------------------------------------------------------
app.get('/api/users/:_id/logs', function (req, res) {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === userId);

  if (!user) {
    return res.json({ error: 'User not found' });
  }

  // 1. Initial filter by user ID
  let userExercises = exercises.filter(ex => ex._id === userId);

  // 2. Date filtering
  let fromDate, toDate;
  
  if (from) {
    fromDate = new Date(from);
    if (isNaN(fromDate.getTime())) {
      return res.json({ error: 'Invalid "from" date format' });
    }
  }

  if (to) {
    toDate = new Date(to);
    if (isNaN(toDate.getTime())) {
      return res.json({ error: 'Invalid "to" date format' });
    }
  }

  if (fromDate || toDate) {
    userExercises = userExercises.filter(ex => {
      const exDate = new Date(ex.date); // Date object from toDateString format
      let isWithinRange = true;

      if (fromDate) {
        // Must be on or after the 'from' date (at the start of the day)
        isWithinRange = isWithinRange && exDate.getTime() >= fromDate.getTime();
      }
      
      if (toDate) {
        // Must be on or before the 'to' date (at the end of the day)
        // Add a day to 'toDate' and check if 'exDate' is before it to include the whole 'toDate' day
        const endOfDayToDate = new Date(toDate);
        endOfDayToDate.setDate(endOfDayToDate.getDate() + 1);
        isWithinRange = isWithinRange && exDate.getTime() < endOfDayToDate.getTime();
      }

      return isWithinRange;
    });
  }


  // 3. Limit filtering
  let logLimit = limit ? parseInt(limit, 10) : userExercises.length;
  if (isNaN(logLimit) || logLimit < 0) {
    logLimit = userExercises.length;
  }
  
  userExercises = userExercises.slice(0, logLimit);


  // 4. Format the final log array
  const log = userExercises.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date,
  }));

  // 5. Construct final response
  res.json({
    _id: user._id,
    username: user.username,
    count: log.length,
    log: log
  });

});


// listen for requests :)
var listener = app.listen(process.env.PORT || 3000, function () {
  console.log('Your app is listening on port ' + listener.address().port);
});