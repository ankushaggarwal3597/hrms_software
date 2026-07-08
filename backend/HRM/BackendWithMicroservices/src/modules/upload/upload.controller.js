const db = require('../../models');

exports.uploadProfilePhoto = async (req, res) => {
  try {

    if (!req.file) {
      return res.status(400).json({
        message: 'No file uploaded',
      });
    }

    const imageUrl =
      `${req.protocol}://${req.get('host')}` +
      `/uploads/profiles/${req.file.filename}`;

    // update employee profile image
    await db.Employee.update(
      {
        profile_image: imageUrl,
      },
      {
        where: {
          id: req.userId,
        },
      }
    );

    return res.status(200).json({
      success: true,
      imageUrl,
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      message: 'Upload failed',
    });

  }
};