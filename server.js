const express = require('express');
const dotenv = require('dotenv');
dotenv.config();
require('./database/database');

const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
app.use(express.json());

app.use(userRoutes);
app.use('/api/auth', authRoutes);

const PORT = process.env.PORT;
app.listen(PORT, () => {
    console.log(`Server is running on PORT :${PORT}`);
});