const { registerStudent } = require("./auth.service");

const register = async (req, res, next) => {
  try {
    const student = await registerStudent(req.body);

    return res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: {
        student: {
          id: student._id,
          name: student.name,
          email: student.email,
          collegeId: student.collegeId,
          emailVerified: student.emailVerified,
          createdAt: student.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register };
