const cron = require('node-cron');
const db = require('../models');
const { Op } = require('sequelize');
const { Holiday, Attendance } = require('../models');

const runAutoAttendance = () => {
    // run every day 
    cron.schedule(' * * * * *', async () => {
        console.log('Running auto attendance task...');

        try {
            const today = new Date().toISOString().split('T')[0]

            // checking if today is a holiday
            const isHoliday = await Holiday.findOne({ where: { date: today } });
            const dayOfWeek = new Date().getDay(); // 0 - Sunday, 6 - Saturday

            if (isHoliday || dayOfWeek === 0) {  // assuming sunday is a off
                console.log('Today is a holiday. Skipping auto attendance.');
                return;
            }

            // fetching all employees
            const employees = await db.Employee.findAll({ attributes: ['id'] });

            for (const emp of employees) {

                const record = await Attendance.findOne({
                    where: {
                        employeeId: emp.id,
                        date: today
                    }
                })

                if (!record) {

                    try {
                        // mark absent (if no attendance record found for today)
                        await Attendance.create({
                            employeeId: emp.id,
                            date: today,
                            status: 'absent',
                            clock_in: null,
                            clock_out: null


                        })
                        console.log(`Marked Employee ${emp.id} as Absent`)

                    } catch (error) {
                        console.error(`error marking absent for ${emp.id}: `, err.message)

                    }

                } else if (record.clock_in && !record.clock_out) {
                    // auto clock-out ( if they forgot )
                    // option : setting clock-out to shift End time, OR mark as 'timeout-error'
                    record.clock_out = new Date(); // or shift end time
                    record.status = 'short-fall' //flag for hr to check

                    await record.save()
                    console.log(`Auto-closed Employee ${emp.id} for attendance`)

                }
            }
            console.log("Auto Attendance Complete.")

        } catch (error) {
            console.error("Scheduler Crashed:", error)
        }

    })
}

module.exports = runAutoAttendance