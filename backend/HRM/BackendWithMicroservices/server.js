require('dotenv').config();
const app = require('./src/app');
const db = require('./src/models');

const runAutoAttendance = require('./src/services/attendanceScheduler')


async function startServer() {
  try {
    await db.sequelize.authenticate();
    console.log('✅ Database connection established successfully.');
    
    // { force: true } will drop and recreate all tables. 
    // using just for the initial development phase, so that any changes in models are reflected immediately.
    // await db.sequelize.sync({ force: true });                                          // through this line, sequelize will create the tables in the database based on your models
    await db.sequelize.sync();
    console.log('🔄 All models were synchronized successfully.');


    const PORT = process.env.PORT || 5000;
    runAutoAttendance();
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}.`);
    });

  } catch (error) {
    console.error('❌ Unable to connect to the database or start server:', error);
  }
}

startServer();