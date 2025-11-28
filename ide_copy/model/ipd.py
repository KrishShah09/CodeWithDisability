import os
import subprocess
import speech_recognition as sr
import pyttsx3
import re
import json
import sys

# Initialize the text-to-speech engine
engine = pyttsx3.init()


def debug_print(message):
    """Helper function for debugging - now only prints to stderr"""
    sys.stderr.write(f"DEBUG: {message}\n")
    sys.stderr.flush()


def load_mappings():
    """Load both action and command mappings"""
    try:
        actions_path = os.path.join(os.path.dirname(__file__), 'actions_mapping.json')
        commands_path = os.path.join(os.path.dirname(__file__), 'command_mapping.json')
        
        with open(actions_path, 'r') as f:
            actions = json.load(f)
        with open(commands_path, 'r') as f:
            commands = json.load(f)
            
        debug_print(f"Loaded {len(actions['actions'])} actions and {len(commands['commands'])} commands")
        return actions, commands
    except Exception as e:
        debug_print(f"Error loading mappings: {str(e)}")
        return {"actions": {}}, {"commands": []}

# Initialize mappings
action_mapping, command_mapping = load_mappings()


def speak(text):
    """Function to convert text to speech."""
    engine.say(text)
    engine.runAndWait()


def listen():
    """Listen for voice input with debug logging"""
    debug_print("Starting voice recognition...")
    recognizer = sr.Recognizer()

    try:
        with sr.Microphone() as source:
            debug_print("Listening for commands...")
            audio = recognizer.listen(source)
            command = recognizer.recognize_google(audio).lower()
            debug_print(f"Recognized command: {command}")
            return command

    except sr.UnknownValueError:
        debug_print("Could not understand audio")
        return None
    except sr.RequestError as e:
        debug_print(f"Speech recognition error: {str(e)}")
        return None
    except Exception as e:
        debug_print(f"Unexpected error in listen(): {str(e)}")
        return None


def create_file(file_name):
    """Function to create a new file."""
    with open(file_name, "w") as f:
        f.write("")  # Create an empty file
    speak("File created.")


def open_file(file_name):
    """Function to open a specified file."""
    subprocess.Popen(["C:\\Users\\PARAM\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe",
                     file_name])  # This opens the file without blocking
    speak("Opening file.")


def write_to_file(file_name, content):
    """Function to write content to a specified file."""
    with open(file_name, "a") as f:  # Append mode
        f.write(content + "\n")
    speak("Text written to file.")


def create_folder(folder_name):
    """Function to create a new folder."""
    os.makedirs(folder_name, exist_ok=True)
    speak("Folder created.")


def open_chrome():
    """Function to open Chrome."""
    subprocess.run(["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"]
                   )  # Adjust path if necessary
    speak("Chrome opened.")


def open_vscode():
    """Function to open Visual Studio Code."""
    subprocess.run(["C:\\Users\\PARAM\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe"]
                   )  # Adjust path if necessary
    speak("Visual Studio Code opened.")


class VoiceCommandMode:
    def __init__(self):
        self.coding_mode = False
        self.debug_print("Voice command mode initialized")

    def debug_print(self, message):
        sys.stderr.write(f"DEBUG: {message}\n")
        sys.stderr.flush()

    def is_coding_mode(self):
        return self.coding_mode

    def start_coding_mode(self):
        self.coding_mode = True
        self.debug_print("Coding mode activated")
        speak("Coding mode activated")  # Add voice feedback
        print("MODE_CHANGE:START_CODING")
        sys.stdout.flush()

    def stop_coding_mode(self):
        self.coding_mode = False
        self.debug_print("Coding mode deactivated")
        speak("Coding mode deactivated")  # Add voice feedback
        print("MODE_CHANGE:STOP_CODING")
        sys.stdout.flush()


# Initialize command mode
command_mode = VoiceCommandMode()


def map_command_to_c_code(command):
    """Map voice command to C code using loaded mappings"""
    debug_print(f"Processing command: {command}")
    
    try:
        # Process actions first
        if command in action_mapping["actions"]:
            action = action_mapping["actions"][command]
            debug_print(f"Found action: {action}")
            
            # Handle mode switching
            if action == "START_CODE_MODE":
                command_mode.start_coding_mode()
                return None
            elif action == "STOP_CODE_MODE":
                command_mode.stop_coding_mode()
                return None
            
            # Handle other actions
            print(f"Command matched:{action}")
            sys.stdout.flush()
            return action

        # Rest of the function handles code commands
        if command_mode.is_coding_mode():
            debug_print("In coding mode, checking code commands...")
            for item in command_mapping["commands"]:
                try:
                    match = re.match(item["pattern"], command)
                    if match:
                        c_code = item["template"]
                        for i, group in enumerate(match.groups(), start=1):
                            c_code = c_code.replace(f"${i}", group)
                        print(f"Command matched:{c_code}")
                        sys.stdout.flush()
                        return c_code
                except Exception as e:
                    continue
            
            print("NO_MATCH:Command not recognized in coding mode")
            sys.stdout.flush()
        else:
            print("NO_MATCH:Please enter coding mode first")
            sys.stdout.flush()

        return None
    except Exception as e:
        debug_print(f"Error: {str(e)}")
        print(f"SYSTEM_MSG:Error processing command: {str(e)}")
        sys.stdout.flush()
        return None


def handle_nested_command():
    """Recursive function to handle nested commands within structures."""
    inner_code = []
    while True:
        speak("What would you like to add within this block? Say 'stop' to close.")
        command = listen()

        if command and "stop loop" in command.lower():
            speak("Closing current block.")
            break

        if command:  # Check if a valid command was captured
            c_code = map_command_to_c_code(command)
            if c_code:
                if "$INNER" in c_code:
                    # Start a new nested block
                    speak("Starting a nested block.")
                    inner_nested_code = handle_nested_command()  # Recursively handle nested code
                    # Insert the nested code in place of $INNER
                    c_code = c_code.replace(
                        "$INNER", "\n".join(inner_nested_code))
                inner_code.append(c_code)
            else:
                speak("Command not recognized.")
        else:
            speak("Could not understand the command, please try again.")

    return inner_code


def handle_command(command):
    """Main function to handle high-level commands."""
    global current_file
    if "create file" in command:
        file_name = command.replace("create file ", "") + ".c"
        create_file(file_name)
        current_file = file_name
    elif "open file" in command:
        if current_file:
            open_file(current_file)
        else:
            speak("Please specify the file you want to open.")
            file_name = listen()
            if file_name:
                file_name = file_name + ".c"  # Assume a .c extension
                open_file(file_name)
                current_file = file_name
            else:
                speak("No file name was provided.")
    elif "write in the file" in command:
        if current_file:
            speak(
                "Please tell me the C command you want to write or say 'stop' to finish.")
            while True:
                text = listen()
                if text and "stop" in text.lower():
                    speak("Stopped writing to the file.")
                    break
                elif text:  # Ensure that text is not None
                    c_code = map_command_to_c_code(text)
                    if c_code and "$INNER" in c_code:
                        # If the command has a nested structure
                        speak("Starting a new block.")
                        nested_code = handle_nested_command()  # Start a nested structure
                        c_code = c_code.replace(
                            "$INNER", "\n".join(nested_code))
                        # Write the full nested structure to file
                        write_to_file(current_file, c_code)
                    elif c_code:
                        # For non-nested commands
                        write_to_file(current_file, c_code)
                    else:
                        speak("Command not recognized.")
                else:
                    speak("Could not capture any command. Please try again.")
        else:
            speak("No file has been created yet.")
    elif "create folder" in command:
        folder_name = command.replace("create folder ", "")
        create_folder(folder_name)
    elif "open chrome" in command:
        open_chrome()
    elif "open vs code" in command:
        open_vscode()
    elif "run" in command:
        file_name = command.replace("run ", "") + ".c"
        run_c_file(file_name)
    else:
        speak("Command not recognized.")


def run_c_file(file_name):
    """Function to compile and run a C file."""
    # Compile the C file
    compiled_name = "compiled_program"
    compile_process = subprocess.run(
        ["gcc", file_name, "-o", compiled_name], capture_output=True, text=True)

    if compile_process.returncode == 0:
        speak(f"Running {file_name}")
        # Run the compiled program
        subprocess.run([f"./{compiled_name}"])
    else:
        speak("There was an error compiling the file.")
        print(compile_process.stderr)


# Initialize a variable to keep track of the current file
current_file = ""


def main():
    """Main loop with enhanced command processing"""
    debug_print("Voice recognition system starting...")
    print("SYSTEM_MSG:Voice recognition started")
    sys.stdout.flush()

    while True:
        try:
            command = listen()
            if command:
                # Always print what user said
                print(f"USER_SAID:{command}")
                sys.stdout.flush()

                code = map_command_to_c_code(command)
                if code is None:
                    debug_print("Command processed (mode switch)")
                    continue
        except Exception as e:
            debug_print(f"Error in main loop: {str(e)}")
            print(f"SYSTEM_MSG:Error in voice recognition: {str(e)}")
            sys.stdout.flush()
            continue


if __name__ == "__main__":
    main()
