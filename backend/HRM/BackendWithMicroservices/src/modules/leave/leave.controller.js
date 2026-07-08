const db = require('../../models')
const LeaveBalance = db.LeaveBalance
const { Op, where } = require('sequelize')
const emailService = require('../../utils/emailService')

// helper fxn to cal. business days (mon-fri)
function getBusinessDays(startDate, endDate) {
    const start = new Date(startDate)
    const end = new Date(endDate)
    let count = 0
    const curDate = new Date(start.getTime())
    while (curDate <= end) {
        const dayOfWeek = curDate.getDate()
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            count++
        }
        curDate.setDate(curDate.getDate() + 1)
    }
    return count
}



// get all leave types (sick, vacation, wfh)
exports.getAllLeaveTypes = async (req, res) => {
    try {
        // const leaveTypes = await db.LeaveType.findAll()
        const types = await db.LeaveType.findAll();
        res.status(200).send(types)
    } catch (error) {
        res.status(500).send({ message: error.message })
    }
}




// for employee to request leave
exports.createLeaveRequest = async (req, res) => {
    try {
        const { leaveTypeId, startDate, endDate, reason } = req.body
        const employeeId = req.userId  //from auth middleware

        const LeaveType = await db.LeaveType.findByPk(leaveTypeId)
        if (!LeaveType) {
            return res.status(404).send({ message: "Leave type not found" })
        }

        // checking leave balance
        const requestedDays = getBusinessDays(startDate, endDate)
        if (requestedDays <= 0) {
            return res.status(400).send({ message: "Invalid date range. Must be at least 1 day. " })
        }

        // here we have mapped leave balance to employee and leave type from the join table
        const balance = await LeaveBalance.findOne({
            where: {
                employeeId: employeeId,
                leaveTypeId: leaveTypeId
            }
        })

        if (!balance) {
            return res.status(400).send({ message: "No leave balance found for the year for this leave type." })
        }

        const availableDays = balance.total_leaves - balance.used_leaves;
        if (requestedDays > availableDays) {
            return res.status(400).send({ message: `insufficient balance. You have ${availableDays} days remaining, but you are requesting ${requestedDays} days.` })
        }

        let newRequest = {
            employeeId,
            leaveTypeId,
            startDate,
            endDate,
            reason,
            managerApproval: 'pending',
            hrApproval: 'pending'
        }

        //this is our special logic
        // auto-approve if no manager/HR approval needed

        // if (LeaveType.requireHR === false) {
        //     newRequest.hrApproval = ' approved '
        // }

        // if (LeaveType.requiresManager === false) {
        //     newRequest.managerApproval = ' approved '
        // }


        const leaveRequest = await db.LeaveRequest.create(newRequest)
        res.status(201).send(leaveRequest);

    } catch (error) {
        res.status(500).send({ message: error.message })
    }
}


// for a manager or HR to approve/reject a request
exports.approveLeaveRequest = async (req, res) => {
    // try {
    //     const { approvalStatus } = req.body; // 'approved' or 'rejected'
    //     const { id: leaveRequestId } = req.params;
    //     const approverId = req.userId; // from auth middleware

    //     if (!['approved', 'rejected'].includes(approvalStatus)) {
    //         return res.status(400).send({ message: "Invalid approval status."})
    //     }

    //     const leaveRequest = await db.LeaveRequest.findOne({
    //         where: { id: leaveRequestId },
    //         include: {  // getting employee info, with their manger's id
    //             model: db.Employee,
    //             attributes: [ 'id', 'manager_id']
    //         }
    //     })  

    //     if (!leaveRequest) {
    //         return res.status(404).send({ message: " leave request not found."})
    //     }

    //     const approver = await db.Employee.findByPk(approverId, { attributes: ['role']})
    //     const isHR = approver.role === 'hr'
    //     const isManager = leaveRequest.Employee.manager_id === approverId

    //     if (!isHR && !isManager) {
    //         return res.status(403).send({ message: "Forbidden: You are not authorized to approve this request."})
    //     }

    //     // assuming 'pending ' is the default status
    //     const wasPending = leaveRequest.finalStatus === 'pending'

    //     // applying the aprroval
    //     if (isManager) {
    //         leaveRequest.managerApproval = approvalStatus;
    //     }
    //     if (isHR) {
    //         leaveRequest.hrApproval = approvalStatus;
    //     }

    //     // 'beforeSave' hook in the model will automatically update the 'finalStatus'
    //     await leaveRequest.save();


    //     await leaveRequest.reload(); // to get updated finalStatus

    //     //4. deduction logic of leave
    //     // deducting leave balance if finalStatus is approved
    //     if ( wasPending && leaveRequest.finalStatus === ' approved') {
    //         const requestedDays = getBusinessDays(leaveRequest.startDate, leaveRequest.endDate)

    //         //find the balance record and deducting the days

    //         // const balance = await LeaveBalance.Employee.findOne({             // assuming LeaveBalance is a top level model
    //         const balance = await LeaveBalance.findOne({
    //             where: {
    //                 employeeId: leaveRequest.Employee.id,
    //                 leaveTypeId: leaveRequest.leaveTypeId
    //             }
    //         })

    //         if (balance) {
    //             balance.used_leaves += requestedDays
    //             await balance.save()
    //         } else {
    //             console.error( ` CRITICAL: Could not find balance for employee ${leaveRequest.Employee.id} to deduct leave.` )
    //         }
    //     }
    //     res.status(200).send(leaveRequest);     

    // } catch (error) {
    //     res.status(500).send({ message: error.message })
    // }













    try {
        const { approvalStatus } = req.body; // 'approved' or 'rejected'
        const { id: leaveRequestId } = req.params;
        const approverId = req.userId; // from auth middleware     // here we are storing the id of the login user making the approval

        if (!['approved', 'rejected'].includes(approvalStatus)) {
            return res.status(400).send({ message: "invalid approval status" })
        }

        // 1. find the request
        const leaveRequest = await db.LeaveRequest.findOne({
            where: { id: leaveRequestId },
            include: {
                model: db.Employee,
                attributes: ['id', 'manager_id']
            }
        })

        if (!leaveRequest) return res.status(404).send({ message: "Leave request not found." });

        // 2. Authorization Check
        const approver = await db.Employee.findByPk(approverId, { attributes: ['role'] });
        const isHR = approver.role === 'hr' || approver.role === 'admin';
        const isManager = leaveRequest.Employee.manager_id === approverId;

        if (!isHR && !isManager) {
            return res.status(403).send({ message: "Forbidden: Not authorized." });
        }

        // 3. Update Status
        // Capture status BEFORE saving to know if we just transitioned to approved
        const previousFinalStatus = leaveRequest.finalStatus;

        if (isManager) leaveRequest.managerApproval = approvalStatus;
        if (isHR) leaveRequest.hrApproval = approvalStatus;

        // The 'beforeSave' hook in your model calculates 'finalStatus'
        await leaveRequest.save();

        // Reload to get the calculated finalStatus from the database
        await leaveRequest.reload();

        // 4. DEDUCTION LOGIC
        // Only deduct if it wasn't approved before, and it IS approved now.
        if (previousFinalStatus !== 'approved' && leaveRequest.finalStatus === 'approved') {

            const requestedDays = getBusinessDays(leaveRequest.startDate, leaveRequest.endDate);

            const balance = await db.LeaveBalance.findOne({
                where: {
                    employeeId: leaveRequest.Employee.id,
                    leaveTypeId: leaveRequest.leaveTypeId
                }
            });

            if (balance) {
                // Update the counters
                balance.used_leaves = (balance.used_leaves || 0) + requestedDays;

                // Ensure remaining leaves doesn't go below zero (optional safety)
                balance.remaining_leaves = balance.total_leaves - balance.used_leaves;

                await balance.save();
                console.log(`Deducted ${requestedDays} days from Employee ${leaveRequest.Employee.id}`);
            } else {
                console.error(`CRITICAL: No balance record found for Employee ${leaveRequest.Employee.id}`);
                // Optional: You might want to revert the approval here if no balance exists
            }
        }

        // notification email logic
        const employee = await db.Employee.findByPk(leaveRequest.Employee.id)

        if (leaveRequest.finalStatus === 'approved') {
            await emailService.sendEmail(
                employee.email,
                "Leave Approved",
                `Your leave from ${leaveRequest.startDate} to ${leaveRequest.endDate} has been approved`
            )
        } else if (leaveRequest.finalStatus === 'rejected') {
            await emailService.sendEmail(
                employee.email,
                "Leave rejected",
                `Your Leave request has been rejected.`
            )
        }

        res.status(200).send(leaveRequest);
    } catch (error) {
        console.error(error)
        res.status(500).send({ message: error.message })

    }

}



// get logged-in employee's own requests

exports.getMyLeaveRequests = async (req, res) => {
    try {
        const employeeId = req.userId;
        const requests = await db.LeaveRequest.findAll({
            where: { employeeId: employeeId },
            include: { model: db.LeaveType, attributes: ['name'] },
            order: [['startDate', 'DESC']]
        })
        res.status(200).send(requests)
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}



exports.getPendingRequests = async (req, res) => {
    try {
        const approverId = req.userId;
        const approver = await db.Employee.findByPk(approverId, { attributes: ['role'] })

        let pendingRequests = []

        if (approver.role === 'hr' || approver.role === 'admin') {
            pendingRequests = await db.LeaveRequest.findAll({
                where: {
                    hrApproval: 'pending',
                    finalStatus: 'pending'
                },
                include: [
                    { model: db.Employee, attributes: ['first_name', 'last_name', 'email'] },
                    { model: db.LeaveType, attributes: ['name'] }
                ]
            })
        } else if (approver.role === 'manager') {
            pendingRequests = await db.LeaveRequest.findAll({
                where: {
                    hrApproval: 'pending',
                    finalStatus: 'pending'
                },
                include: [
                    {
                        model: db.Employee,
                        attributes: ['first_name', 'last_name', 'email'],
                        where: { manager_id: approverId } // Only employees managed by them
                    },
                    { model: db.LeaveType, attributes: ['name'] }
                ]
            })
        }
        res.status(200).send(pendingRequests);
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}



// for hr to create a new type of leave
exports.createLeaveType = async (req, res) => {
    try {

        //1. checking user is hr or not
        const requestor = await db.Employee.findByPk(req.userId)
        if (requestor.role !== 'hr') {
            return res.status(403).send({ message: "only hr can create leave types." })
        }

        // 2. get data from body
        const { name, requiresManager, requireHR } = req.body

        //3. create
        const newType = await db.LeaveType.create({
            name,
            requiresManager: requiresManager !== undefined ? requiresManager : true,
            requireHR: requireHR !== undefined ? requireHR : false
        })

        res.status(201).send(newType)
    } catch (error) {
        res.status(500).send({ message: error.message })
    }
}


// fxn for calender events sync
exports.getCalenderEvents = async (req, res) => {
    try {
        const userId = req.userId;
        const userRole = req.userRole;

        let employeeFilter = {}

        // role based filtering
        if (userRole === 'hr') {
            // he sees all (no filter needed)
            employeeFilter = {}
        } else if (userRole === 'manager') {
            // manager sees their employees' leaves
            const managedEmployees = await db.Employee.findAll({
                where: { manager_id: userId },
                attributes: ['id']
            })

            const allowedIds = managedEmployees.map(s => s.id)
            allowedIds.push(userId) // including their own leaves too add manager too

            employeeFilter = { employeeId: allowedIds }
        }
        else {
            // Employee sees: only themselves
            employeeFilter = { employeeId: userId }
        }


        // FETCHING DATA

        //1. getting approved leaves
        const leaves = await db.LeaveRequest.findAll({
            where: {
                ...employeeFilter,
                finalStatus: 'approved'
            },
            include: [{ model: db.Employee, attributes: ['first_name', 'last_name'] }]
        })


        //b. getting attendance records
        // querying the db first
        const attendanceList = await db.Attendance.findAll({
            where: employeeFilter, //apply the same if filter
            include: [{ model: db.Employee, attributes: ['first_name', 'last_name'] }]

        })

        // format for frontend calender
        const events = []

        leaves.forEach(l => {
            events.push({
                title: `${l.Employee.first_name}: Leave`,
                start: l.startDate,
                end: l.endDate,
                color: '#EF4444',
                type: 'leave'
            })
        })

        attendanceList.forEach(a => {
            // assuming attendance has a 'date' or 'clockInTime' field
            // using a.date based on our previous hint
            events.push({
                title: `${a.Employee.first_name} : Present`,
                start: a.date,  // or a.clockInTime
                end: a.date,    // or a.clockOutTime
                color: '#10B981',
                type: 'attendance'
            })
        })

        res.status(200).send(events)

    } catch (error) {
        console.error(" Calender Error: ", error)
        res.status(500).send({ message: error.message })
    }
}