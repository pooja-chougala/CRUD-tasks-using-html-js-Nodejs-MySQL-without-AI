const express=require("express");
const mysql=require("mysql2");
const cors=require("cors");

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
    const{ firstName, lastName, emailId, password }=request.body;
   if(!firstName || !lastName || !emailId || !password){
    return response.status(400).json({message:"all fields are required"});
   }
   const insSql="INSERT INTO users (firstName, lastName, emailId, password) VALUES(?,?,?,?)";
   db.query(insSql,[firstName, lastName, emailId, password],(error,result)=>{
    if(error){
        console.error(error);
       return response.json({message:"database error"})
    }
    response.json({
        message:"user registered successfully"
    })
   });
})

app.get("/users",(request,response)=>{
   const selectSql="SELECT id, firstName, lastName, emailId FROM users";

   db.query(selectSql,(error,rows)=>{
       if(error){
           console.error(error);
           return response.status(500).json({
               message:"database error"
           });
       }

       response.status(200).json(rows);
   });
});

app.listen(3000,()=>{
    console.log("Server running on http://localhost:3000");
});
