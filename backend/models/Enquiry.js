const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Enquiry = sequelize.define(
  "Enquiry",
  {
    industry: { type: DataTypes.STRING, allowNull: false },
    enquiry_for: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    contact: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
  },
  {
    tableName: "enquiries",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
  }
);

module.exports = Enquiry;
