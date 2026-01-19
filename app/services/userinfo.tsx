import { db } from "../../firebaseConfig";
import { collection, doc, setDoc } from "firebase/firestore";

const saveUserInfo = async (
  name: string,
  fullName: string,
  email: string,
  contactNumber: string,
  location: string,
  aboutUs: string
) => {
  try {
    const restaurantRef = doc(collection(db, "restaurants"), name);
    await setDoc(restaurantRef, {
      fullName,
      email,
      contactNumber,
      location,
      aboutUs,
    });

    return { success: true };
  } catch (error) {
    console.error("Error saving restaurant info:", error);
    return { success: false, error };
  }
};

export default saveUserInfo;
