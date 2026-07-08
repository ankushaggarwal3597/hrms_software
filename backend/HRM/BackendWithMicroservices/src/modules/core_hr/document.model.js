const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.config');

const Document = sequelize.define(
  'Document',
  {

    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },

    title: {
      type: DataTypes.STRING,
      allowNull: false
    },

    file_url: {
      type: DataTypes.TEXT,
      allowNull: false
    },

    document_code: {
      type: DataTypes.ENUM(

        'pan_card',
        'aadhaar_card',

        'resume',

        'passport_photo',

        'tenth_marksheet',

        'twelfth_marksheet',

        'graduation_degree',

        'offer_letter',

        'bank_proof'

      ),
      allowNull: false
    },

    verification_status: {
      type: DataTypes.ENUM(
        'pending',
        'verified',
        'rejected'
      ),
      defaultValue: 'pending'
    },

    remarks: {
      type: DataTypes.TEXT,
      allowNull: true
    }

  },
  {
    tableName: 'documents'
  }
);

module.exports = Document;