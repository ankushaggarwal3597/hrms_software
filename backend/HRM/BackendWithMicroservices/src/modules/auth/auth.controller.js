const db = require('../../models');
const Employee = db.Employee;     //selected the empoyee table of db database
const firebaseAdmin = require('../../config/firebase.config')

exports.createProfile = async (req, res) => {
    const { first_name, last_name, email, password, role,branchId } = req.body;
    let createdFirebaseUid = null;

    try {
        //1. validating
        if (!email || !password || !first_name) {
            return res.status(400).send({ message: ` ${email} , ${password} , ${first_name} are required` });
        } 
        
        //2. create user in firebase auth
        const firebaseUser = await firebaseAdmin.auth().createUser({
            email: email,
            password: password,
            displayName: `${first_name} ${last_name} || ''`,
            emailVerified: false,
            disabled: false
        })

        createdFirebaseUid = firebaseUser.uid   //storing uid for roollback if mysql fails

        //3. creating user in mysql employee table
        const newEmployee = await Employee.create({
            id: createdFirebaseUid,
            first_name: first_name,
            last_name: last_name,
            email: email,
            role: role || 'employee',
            branchId: branchId || null
        })

        res.status(201).send({ 
            message: "User crated in firebase and system",
            firebaseUid: createdFirebaseUid,
            employee: newEmployee
        })

    } catch (error) {
        console.error("registration Error: ", error)

        //rollback strategy if mysql fails after firebase user creation
        //firebase uid will be deleted
        if (createdFirebaseUid) {
            await firebaseAdmin.auth().deleteUser(createdFirebaseUid).catch(err => console.log("rollback failed", err))
        }

        res.status(500).send({ 
            message: "registration failed",
            error: error.message 
        })
    }
}