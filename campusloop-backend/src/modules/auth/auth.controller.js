const { registerStudent } = require("./auth.service");

const register = async (req, res) => {
  const student = await registerStudent(req.body);

  return res.status(201).json({
    success: true,
    message: "Student registered successfully",
    data: {
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
      },
    },
  });
};

module.exports = { register };
