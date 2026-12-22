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

output "rds_endpoint" {
  description = "PostgreSQL RDS endpoint"
  value       = aws_db_instance.postgres.endpoint
}

output "db_secret_arn" {
  description = "ARN of the Secrets Manager secret holding database credentials"
  value       = aws_secretsmanager_secret.db_credentials.arn
}

output "frontend_bucket_name" {
  description = "Name of the S3 bucket hosting the React frontend"
  value       = aws_s3_bucket.frontend.bucket
}

output "cloudfront_distribution_id" {
  description = "ID of the CloudFront distribution for the frontend"
  value       = aws_cloudfront_distribution.frontend.id
}

output "cloudfront_domain_name" {
  description = "Domain name of the CloudFront distribution"
  value       = aws_cloudfront_distribution.frontend.domain_name
}
