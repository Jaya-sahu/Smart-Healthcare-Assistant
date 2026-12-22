import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Reusable Button component
 * @param {string} variant - 'primary' | 'secondary' | 'outline' | 'ghost'
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {boolean} block - full width button
 * @param {string} to - if provided, renders as react-router Link
 * @param {string} href - if provided, renders as anchor tag
 * @param {React.ReactNode} icon - optional icon component
 * @param {React.ReactNode} children - button label
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  block = false,
  to,
  href,
  icon,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size !== 'md' ? `btn-${size}` : '',
    block ? 'btn-block' : '',
    className
  ].filter(Boolean).join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {icon && <span className="btn-icon">{icon}</span>}
        <span>{children}</span>
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {icon && <span className="btn-icon">{icon}</span>}
        <span>{children}</span>
      </a>
    );
  }

  return (
    <button type={type} className={classes} onClick={onClick} {...props}>
      {icon && <span className="btn-icon">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
