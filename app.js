const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const bcrypt = require('bcrypt')
const app = express()
app.use(express.json())
let db = null
const dbPath = path.join(__dirname, 'userData.db')
const InitialiseServerAndDB = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000)
  } catch (e) {
    console.log(`DB Error : ${e.message}`)
  }
}
InitialiseServerAndDB()
//api1 Register
app.post('/register', async (request, response) => {
  const {username, name, password, gender, location} = request.body
  let hashedPassword = await bcrypt.hash(password, 10) //Hashing the given password
  console.log(hashedPassword)
  let checkTheUsername = `
            SELECT *
            FROM user
            WHERE username = '${username}';`
  let userData = await db.get(checkTheUsername)
  if (userData === undefined) {
    let postNewUserQuery = `
            INSERT INTO
            user (username,name,password,gender,location)
            VALUES (
                '${username}',
                '${name}',
                '${hashedPassword}',
                '${gender}',
                '${location}'
            );`
    if (password.length < 5) {
      //checking the length of the password
      response.status(400)
      response.send('Password is too short')
    } else {
      await db.run(postNewUserQuery) //Updating data to the database
      response.status(200)
      response.send('User created successfully')
    }
  } else {
    response.status(400)
    response.send('User already exists')
  }
})
//api2 login
app.post('/login', async (request, response) => {
  const {username, password} = request.body
  let checkUsername = `
            SELECT *
            FROM user
            WHERE username = '${username}';`
  let checkUserResult = await db.get(checkUsername)
  if (checkUserResult !== undefined) {
    if (await bcrypt.compare(password, checkUserResult.password)) {
      response.status(200)
      response.send('Login success!')
    } else {
      response.status(400)
      response.send('Invalid password')
    }
  } else {
    response.status(400)
    response.send('Invalid user')
  }
})
//api3 change password
app.put('/change-password', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body
  let checkUsername = `
            SELECT *
            FROM user
            WHERE username = '${username}';`
  let checkUserResult = await db.get(checkUsername)
  let newhashPassword = await bcrypt.hash(newPassword, 10)
  let changepwdQuery = `UPDATE user SET password='${newhashPassword}' WHERE username='${username}';`
  const isPasswordMatched = await bcrypt.compare(
    oldPassword,
    checkUserResult.password,
  )
  if (!isPasswordMatched) {
    response.status(400)
    response.send('Invalid current password')
  } else if (newPassword.length < 5) {
    response.status(400)
    response.send('Password is too short')
  } else {
    await db.run(changepwdQuery)
    response.status(200)
    response.send('Password updated')
  }
})
module.exports = app
