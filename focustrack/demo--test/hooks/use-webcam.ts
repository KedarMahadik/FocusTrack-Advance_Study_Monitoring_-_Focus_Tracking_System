import { useState, useCallback, useRef } from 'react';
import Webcam from 'react-webcam';

export const useWebcam = () => {
  // 1. Reference to the actual HTML Video element
  // We need this to pass the video stream to the AI
  const webcamRef = useRef<Webcam>(null);
  
  // 2. State: Is the camera currently on?
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  // 3. State: Did the user say "No" to permissions?
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Function to turn the camera ON
  const startWebcam = useCallback(() => {
    setCameraError(null);
    setIsWebcamActive(true);
  }, []);

  // Function to turn the camera OFF (cleanup)
  const stopWebcam = useCallback(() => {
    setIsWebcamActive(false);
  }, []);

  // Function to handle permission errors
  const handleCameraError = useCallback((error: any) => {
    console.error("Webcam Error:", error);
    setCameraError("Camera access denied. Please allow permissions.");
    setIsWebcamActive(false);
  }, []);

  return {
    webcamRef,
    isWebcamActive,
    cameraError,
    startWebcam,
    stopWebcam,
    handleCameraError
  };
};