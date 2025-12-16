module.exports = (sequelize, DataTypes) => {
  const JobOpening = sequelize.define("JobOpening", {
    title: { type: DataTypes.STRING, allowNull: false },
    location: { type: DataTypes.STRING },
    type: { type: DataTypes.STRING },
    description: { type: DataTypes.TEXT }
  });

  return JobOpening;
};
