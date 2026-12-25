pub mod commands;
pub mod inbox;
pub mod lightroom;
pub mod migrations;
#[cfg(feature = "desktop")]
mod desktop;
#[cfg(feature = "desktop")]
mod server;

#[cfg(feature = "desktop")]
pub use desktop::run;
