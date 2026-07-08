require('dotenv').config();

const { Sequelize } = require('sequelize');

process.env.TZ = 'Asia/Kolkata';
const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: 'mysql',
        port: process.env.DB_PORT,
        logging: console.log
    }
)

module.exports = sequelize;