import nodemailer from 'nodemailer'

export const sendEmail=async(to,subject,html)=>{
    try{
const transporter = nodemailer.createTransport({
service:'gmail',
  auth: {
    user:process.env.EMAIL_USER,
    pass:process.env.EMAIL_PASS,
  },
});

  const info = await transporter.sendMail({
    from: '"SMART FOOD 🍔" <rohimalaa1@gmail.com>', // sender address
    to,
    subject,
    html
  });


 return info;

    }catch(error){
        console.log("error",error);
        
    }
}