
import {
  useState,
  useEffect,
  useRef,
} from "react";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const { login, googleLogin } = useAuth();

  const googleButtonRef = useRef(null);
  const googleLoginRef = useRef(googleLogin);
  const redirectUserRef = useRef(null);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Redirect according to account role.
  const redirectUser = (loggedInUser) => {
    if (loggedInUser.role === "ADMIN") {
      navigate("/admin");
    } else if (loggedInUser.role === "AGENT") {
      navigate("/agent");
    } else if (loggedInUser.role === "CUSTOMER") {
      navigate("/customer");
    } else {
      setError("Unknown account role.");
    }
  };

  googleLoginRef.current = googleLogin;
  redirectUserRef.current = redirectUser;

  // Initialize Google Identity Services.
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      setError("Google Sign-In is not configured.");
      return;
    }

    let active = true;
    let script = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    const initializeGoogle = () => {
      if (!active || !window.google?.accounts?.id) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,

        callback: async (response) => {
          if (!active) return;

          setError("");
          setGoogleLoading(true);

          try {
            const loggedInUser =
              await googleLoginRef.current(
                response.credential
              );

            if (active) {
              redirectUserRef.current(loggedInUser);
            }
          } catch (err) {
            if (active) {
              setError(
                err.response?.data?.detail ||
                "Google login failed. Please try again."
              );
            }
          } finally {
            if (active) {
              setGoogleLoading(false);
            }
          }
        },
      });

      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = "";

        window.google.accounts.id.renderButton(
          googleButtonRef.current,
          {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            width: 320,
            logo_alignment: "left",
          }
        );
      }
    };

    const handleScriptLoad = () => {
      initializeGoogle();
    };

    if (window.google?.accounts?.id) {
      initializeGoogle();
    } else if (script) {
      script.addEventListener("load", handleScriptLoad);
    } else {
      script = document.createElement("script");

      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = handleScriptLoad;

      script.onerror = () => {
        if (active) {
          setError(
            "Unable to load Google Sign-In. Please try again."
          );
        }
      };

      document.head.appendChild(script);
    }

    return () => {
      active = false;

      if (script) {
        script.removeEventListener("load", handleScriptLoad);
      }
    };
  }, []);

  // Handle email and password input.
  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  // Email and password login.
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const loggedInUser = await login(
        formData.email,
        formData.password
      );

      redirectUser(loggedInUser);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">

        <div className="login-header">
          <h1>SmartDesk AI</h1>

          <p>
            Welcome back! Please sign in to continue.
          </p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label htmlFor="email">
              Email Address
            </label>

            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              Password
            </label>

            <input
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading || googleLoading}
          >
            {loading ? "Signing in..." : "Login"}
          </button>

        </form>

        <div className="login-divider">
          <span>OR</span>
        </div>

        <div className="google-login-section">

          <div
            ref={googleButtonRef}
            className="google-button-container"
          />

          {googleLoading && (
            <p className="google-loading">
              Signing in with Google...
            </p>
          )}

        </div>

        <div className="login-footer">
          <p>
            Don't have an account?{" "}
            <Link to="/register">
              Register here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}

export default Login;
