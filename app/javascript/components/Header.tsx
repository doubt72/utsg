import React from "react";
import Logo from "./Logo";
import { AboutButton, LoginButton, LogoutButton, ProfileButton, SignupButton } from "./utilities/buttons";
import { subtitleName, titleName } from "../utilities/utilities";

interface HeaderProps {
  hideAbout?: string;
  hideProfile?: string;
}

export default function Header({ hideAbout, hideProfile}: HeaderProps) {
  const profileSection = (
    <ProfileButton />
  )

  const loggedIn = (
    <div className="header-section header-right">
      <span className="mr1em" style={{verticalAlign: "-2px"}}>logged in as {localStorage.getItem("username")}</span>
      { (hideProfile === "true") ? '' : profileSection }
      <LogoutButton />
    </div>
  )

  const loggedOut = (
    <div className="header-section header-right">
      <SignupButton />
      <LoginButton />
    </div>
  )

  const headerSection = (
    <div className="header-section">
      <AboutButton />
    </div>
  )

  return (
    <div className="header">
      <Logo />
      <div className="ml025em mr1em">
        <div className="header-name">{ titleName }</div>
        <div className="header-subname">{ subtitleName }</div>
      </div>
      { (hideAbout === "true") ? '' : headerSection }
      { localStorage.getItem("username") ? loggedIn : loggedOut }
    </div>
  )
}
