import {initializeApp} from "firebase/app";
import {initializeAuth,inMemoryPersistence,signInAnonymously} from "firebase/auth";
import {getDatabase,ref,get,set,update,remove,onValue,onDisconnect,runTransaction} from "firebase/database";
window.TinyRacersFirebase={initializeApp,initializeAuth,inMemoryPersistence,signInAnonymously,getDatabase,ref,get,set,update,remove,onValue,onDisconnect,runTransaction};
