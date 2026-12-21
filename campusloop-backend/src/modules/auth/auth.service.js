const argon2 = require("argon2");
const Student = require("../students/student.model");

const registerStudent = async (userData) => {
  const { name, email, password, collegeId } = userData;

  //is exists
  const existingStudent = await Student.findOne({ email });

  if (existingStudent) {
    const error = new Error("Student with this email already exists");
    error.statusCode = 409;

    throw error;
  }

  //hash the password
  const passwordHash = await argon2.hash(password);

  //create account
  const student = await Student.create({
    name,
    email,
    passwordHash,
    collegeId,
  });

  return student;
};

// const isPasswordValid = await argon2.verify(
//   student.passwordHash,
//   password
// );

// if (!isPasswordValid) {
//   throw new Error("Invalid email or password");
// }

module.exports = { registerStudent };
