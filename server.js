const express=require("express");
const mysql=require("mysql2");
const cors=require("cors")

const app=express();
app.use(cors());
app.use(express.json());


const db=mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"",
    database:"crud-task"
});
db.connect((error)=>{
    if(error){
        throw error;
    }
    console.log("connected to MYSQL");
});



app.post("/register",(request,response)=>{
    const {FirstName,LastName,emailId,password}=request.body;
   const insSql="INSERT INTO users (FirstName,LastName,emailId,password) VALUES(?,?,?,?)";
   db.query(insSql,[FirstName,LastName,emailId,password],(error,result)=>{
    if(error){
        console.error(error);
        return response.status(500).json({
            message:"database error"
        })
    }
    response.json({
        message:"user registered successfully"
    })
   });
})

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
