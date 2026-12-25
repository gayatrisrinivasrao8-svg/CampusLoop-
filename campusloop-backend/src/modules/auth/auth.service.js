const argon2 = require("argon2");
const Student = require("../students/student.model");
const { generateAccessToken } = require("../../utils/token");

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

const loginStudent = async ({ email, password }) => {
  // Find student and retrieve passwordHash
  const student = await Student.findOne({ email }).select("+passwordHash");

  if (!student) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // Check account status
  if (student.accountStatus !== "active") {
    const error = new Error("Your account has been suspended");
    error.statusCode = 403;
    throw error;
  }

  // Verify password with Argon2
  const isPasswordValid = await argon2.verify(student.passwordHash, password);

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  //update last login
  student.lastLoginAt = new Date();
  await student.save();

  // Generate JWT access token
  const accessToken = generateAccessToken(student);

  return {
    student,
    accessToken,
  };
};

module.exports = { registerStudent, loginStudent };
