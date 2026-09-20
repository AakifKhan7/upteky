import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const Input = ({ label, error, id, className = "", ...props }) => {
  const generatedId = useId();
  const inputId = id || props.name || generatedId;

  return (
    <label htmlFor={inputId} className="field">
      <span>{label}</span>
      <input id={inputId} className={`${error ? "input-error" : ""} ${className}`} {...props} />
      {error && <small>{error}</small>}
    </label>
  );
};

const PasswordInput = ({ label, error, id, className = "", ...props }) => {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id || props.name || generatedId;

  return (
    <label htmlFor={inputId} className="field">
      <span>{label}</span>
      <div className="password-field">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          className={`${error ? "input-error" : ""} ${className}`}
          {...props}
        />
        <button type="button" onClick={() => setVisible((current) => !current)} aria-label="Toggle password visibility">
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <small>{error}</small>}
    </label>
  );
};

export { Input, PasswordInput };
