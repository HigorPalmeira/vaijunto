import { Enums, Tables, TablesInsert } from "./database.types";

export type Booking = Tables<'bookings'>;
export type NewBooking = TablesInsert<'bookings'>;

export type Profile = Tables<'profiles'>;
export type NewProfile = TablesInsert<'profiles'>;

export type ProfileContact = Tables<'profile_contacts'>;
export type NewProfileContact = TablesInsert<'profile_contacts'>;

export type Ride = Tables<'rides'>;
export type NewRide = TablesInsert<'rides'>;

export type Vehicle = Tables<'vehicles'>;
export type NewVehicle = TablesInsert<'vehicles'>;

export type Shift = Enums<'ride_shifts'>;
export type RideStatus = Enums<'ride_status'>;
export type BookingStatus = Enums<'booking_status'>;
