-- Village and pincode are collected with the state for new students and copied onto each order.
alter table profiles add column village text;
alter table profiles add column pincode text;

alter table orders add column buyer_village text;
alter table orders add column buyer_pincode text;
