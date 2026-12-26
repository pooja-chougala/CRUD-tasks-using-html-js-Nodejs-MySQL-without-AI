function validateForm() {
//     console.log(document.getElementById("firstName").value); 
//     console.log(document.getElementById("lastName").value);
//     console.log(document.getElementById("emailId").value);
//     console.log(document.getElementById("password").value);

// return false;

const userdata={
    firstName:document.getElementById("firstName").value,
    lastName:document.getElementById("lastName").value,
    emailId:document.getElementById("emailId").value,
    password:document.getElementById("password").value
   
} 
console.log(userdata);
const response=fetch("http://localhost:3000/register",{method: "post",headers:{"Content-Type":"application/json"},body:JSON.stringify(userdata)});

const result=response.json();
console.log(result);
return false; 
}
