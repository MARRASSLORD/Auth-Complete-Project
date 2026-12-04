const mongoose = require('mongoose');

const url = process.env.MONGODB_URI;

mongoose.connect(url)
.then(()=>{
    console.log('Database connected successfully');
})
.catch((err)=>{
    console.log('Database error:', err.message);
});