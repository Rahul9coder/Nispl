const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const JobApplication = sequelize.define(
    "JobApplication",
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING,
      },
      position: {
        type: DataTypes.STRING,
      },
      resume: {
        type: DataTypes.STRING,
      },
      message: {
        type: DataTypes.TEXT,
      },
    },
    {
      tableName: "job_applications",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return JobApplication;
};
