output "vpc_id" {
  description = "ID of the VPC"
  value       = aws_vpc.main.id
}

output "public_subnet_ids" {
  description = "IDs of the public subnets"
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "IDs of the private subnets"
  value       = aws_subnet.private[*].id
}

output "db_subnet_group_name" {
  description = "Name of the RDS DB subnet group"
  value       = aws_db_subnet_group.rds_subnet_group.name
}

output "api_security_group_id" {
  description = "ID of the API security group"
  value       = aws_security_group.api_sg.id
}

output "rds_security_group_id" {
  description = "ID of the RDS security group"
  value       = aws_security_group.rds_sg.id
}

output "ec2_instance_id" {
  description = "ID of the API EC2 instance"
  value       = aws_instance.api_server.id
}

output "ec2_public_ip" {
  description = "Public IP of the API EC2 instance"
  value       = aws_instance.api_server.public_ip
}

output "ec2_public_dns" {
  description = "Public DNS of the API EC2 instance"
  value       = aws_instance.api_server.public_dns
}
